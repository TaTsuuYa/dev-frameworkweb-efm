{
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.11";
  outputs = { nixpkgs, ... }:
    let
      pkgs = nixpkgs.legacyPackages.x86_64-linux;
      php = pkgs.php84.buildEnv {
        extraConfig = ''
          upload_max_filesize = 6M
          post_max_size = 8M
          memory_limit = 256M
        '';
      };
    in {
      devShells.x86_64-linux.default = pkgs.mkShell {
        packages = [ php php.packages.composer pkgs.mysql84 pkgs.curl pkgs.unzip pkgs.poppler-utils pkgs.imagemagick pkgs.mailpit pkgs.nodejs_24 ];
      };
    };
}
