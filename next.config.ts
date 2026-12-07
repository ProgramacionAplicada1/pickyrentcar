import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Solo desarrollo: permite abrir la app también en http://127.0.0.1:3000
  // (útil para tener dos sesiones a la vez: localhost y 127.0.0.1 no
  // comparten cookies). No afecta al build de producción.
  allowedDevOrigins: ["127.0.0.1"],
  // En desarrollo Next imprime los argumentos de cada Server Function: eso
  // incluiría contraseñas y la credencial de Google del login. Desactivado.
  logging: {
    serverFunctions: false,
  },
  turbopack: {
    root: projectRoot,
  },
  images: {
    remotePatterns: [
      // Fotos de vehículos y de perfil en Neon Object Storage (bucket público del API).
      {
        protocol: "https",
        hostname: "*.storage.c-8.us-east-2.aws.neon.tech",
        pathname: "/pickyrentcar-publico/**",
      },
    ],
  },
};

export default nextConfig;
