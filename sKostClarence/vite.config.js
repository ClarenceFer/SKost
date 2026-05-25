import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8080", // backend Express
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    // Ensure CSS is extracted and minified
    cssCodeSplit: true,
    cssMinify: true,
    // Ensure all CSS is included
    rollupOptions: {
      output: {
        // Ensure CSS files are generated
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === 'index.css' || assetInfo.name?.endsWith('.css')) {
            return 'assets/[name]-[hash][extname]';
          }
          return 'assets/[name]-[hash][extname]';
        }
      }
    }
  }
});
