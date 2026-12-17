<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::firstOrCreate(['email' => 'demo@example.com'], ['name' => 'Demo', 'password' => 'password']);
        $user->forceFill(['email_verified_at' => now()])->save();
        $user->receipts()->whereNull('image_path')->delete();

        $products = ['Lait' => 7.5, 'Pain' => 1.2, 'Café' => 32, 'Huile' => 85, 'Thé' => 14, 'Riz' => 18, 'Savon' => 9];

        for ($n = 0; $n < 30; $n++) {
            $items = collect(array_rand($products, rand(2, 5)))->map(function ($name) use ($products) {
                $qty = rand(1, 4);

                return ['name' => $name, 'quantity' => $qty, 'unit_price' => $products[$name], 'line_total' => $qty * $products[$name]];
            });
            $total = $items->sum('line_total');

            $user->receipts()->create([
                'status' => 'confirmed',
                'store' => collect(['Marjane', 'Carrefour', 'BIM', 'Aswak Assalam'])->random(),
                'purchased_at' => now()->subDays(rand(0, 240)),
                'currency' => 'MAD',
                'subtotal' => $total,
                'total' => $total,
            ])->items()->createMany($items->all());
        }
    }
}
