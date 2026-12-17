<?php

namespace App\Http\Controllers;

use App\Jobs\ScanReceipt;
use App\Models\Receipt;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Str;

class ReceiptController extends Controller
{
    public function index(Request $request)
    {
        $f = $request->validate([
            'q' => 'nullable|string|max:100', 'item' => 'nullable|string|max:100',
            'min' => 'nullable|numeric', 'max' => 'nullable|numeric',
        ]);
        $like = fn ($v) => '%' . addcslashes($v, '%_\\') . '%';

        return $request->user()->receipts()
            ->when($f['q'] ?? null, fn ($q, $v) => $q->where('store', 'like', $like($v)))
            ->when($f['item'] ?? null, fn ($q, $v) => $q->whereHas('items', fn ($i) => $i->where('name', 'like', $like($v))))
            ->when(isset($f['min']), fn ($q) => $q->where('total', '>=', $f['min']))
            ->when(isset($f['max']), fn ($q) => $q->where('total', '<=', $f['max']))
            ->latest()->latest('id')->paginate(12);
    }

    public function stats(Request $request)
    {
        $base = fn () => $request->user()->receipts()
            ->whereIn('status', ['ready', 'confirmed'])->whereNotNull('total');
        $month = "DATE_FORMAT(COALESCE(purchased_at, created_at), '%Y-%m')";

        return [
            'months' => $base()->selectRaw("$month as label, currency, SUM(total) as total")
                ->groupByRaw("$month, currency")->orderBy('label')->get(),
            'stores' => $base()->selectRaw("COALESCE(store, 'Inconnu') as label, currency, SUM(total) as total")
                ->groupByRaw('label, currency')->orderByDesc('total')->limit(8)->get(),
        ];
    }

    public function image(Request $request, Receipt $receipt)
    {
        $this->owns($request, $receipt);
        abort_unless($receipt->image_path && Storage::exists($receipt->image_path), 404);

        return Storage::response($receipt->image_path);
    }

    public function store(Request $request)
    {
        $request->validate(['image' => 'required|file|mimes:jpg,jpeg,png,pdf|max:5120']);
        $file = $request->file('image');

        $receipt = $request->user()->receipts()->create([
            'image_path' => $file->extension() === 'pdf'
                ? $this->pdfToImage($file->getRealPath())
                : $file->store('receipts'),
        ]);
        ScanReceipt::dispatch($receipt);

        return response()->json($receipt->refresh(), 202);
    }

    // first 3 pages, stacked into one JPEG
    private function pdfToImage(string $pdf): string
    {
        $tmp = sys_get_temp_dir() . '/' . Str::uuid();
        mkdir($tmp);
        try {
            $render = Process::timeout(30)->run(['pdftoppm', '-jpeg', '-r', '150', '-l', '3', $pdf, "$tmp/page"]);
            $pages = glob("$tmp/page*.jpg");
            abort_if($render->failed() || ! $pages, 422, 'PDF illisible.');
            Process::timeout(30)->run(['magick', ...$pages, '-append', "$tmp/out.jpg"])->throw();
            $path = 'receipts/' . Str::uuid() . '.jpg';
            Storage::put($path, file_get_contents("$tmp/out.jpg"));

            return $path;
        } finally {
            File::deleteDirectory($tmp);
        }
    }
    public function show(Request $request, Receipt $receipt)
    {
        $this->owns($request, $receipt);
        $receipt->load('items');

        return $receipt->toArray() + ['amount_mismatch' => $receipt->amountMismatch()];
    }

    public function update(Request $request, Receipt $receipt)
    {
        $this->owns($request, $receipt);
        abort_if($receipt->status === 'pending', 409, 'Scan still running.');

        $data = $request->validate(Receipt::rules());

        DB::transaction(function () use ($receipt, $data) {
            $items = $data['items'];
            unset($data['items']);
            $receipt->update($data + ['status' => 'confirmed']);
            $receipt->items()->delete();
            $receipt->items()->createMany($items);
        });

        return $receipt->load('items');
    }

    public function retry(Request $request, Receipt $receipt)
    {
        $this->owns($request, $receipt);
        abort_unless($receipt->status === 'failed', 409, 'Only failed scans can be retried.');
        $receipt->update(['status' => 'pending']);
        ScanReceipt::dispatch($receipt);

        return response()->json($receipt, 202);
    }

    public function destroy(Request $request, Receipt $receipt)
    {
        $this->owns($request, $receipt);
        if ($receipt->image_path) Storage::delete($receipt->image_path);
        $receipt->delete();

        return response()->noContent();
    }

    private function owns(Request $request, Receipt $receipt): void
    {
        abort_unless($receipt->user_id === $request->user()->id, 404);
    }
}
