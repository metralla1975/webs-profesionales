# Receta: 3D con Three.js + React Three Fiber

**No viene instalado en la plantilla** a propósito: añade ~150–250 KB de JS y consumo de GPU.
Úsalo sólo cuando el 3D aporte algo que 2D no puede: un producto que se gira, un objeto de marca
icónico, una escena que ES el concepto. No para "fondos con partículas".

## Instalar (sólo en el proyecto que lo necesite)

```bash
cd proyectos/<slug>
npm i three @react-three/fiber @react-three/drei
npm i -D @types/three
```

## Patrón recomendado

`src/components/three/scene.tsx`:

```tsx
"use client";

import { Canvas } from "@react-three/fiber";
import { Environment, Float, useGLTF } from "@react-three/drei";
import { Suspense } from "react";

function Model() {
  const { scene } = useGLTF("/models/producto.glb"); // GLB comprimido (Draco/Meshopt), < 2 MB
  return <primitive object={scene} />;
}

export default function Scene() {
  return (
    <Canvas
      dpr={[1, 1.75]}                // limita la resolución en pantallas retina
      camera={{ position: [0, 0, 4], fov: 35 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      frameloop="demand"             // sólo renderiza cuando algo cambia
    >
      <Suspense fallback={null}>
        <Float speed={1.2} rotationIntensity={0.4}>
          <Model />
        </Float>
        <Environment preset="studio" />
      </Suspense>
    </Canvas>
  );
}
```

Cárgalo de forma diferida y con alternativa estática:

```tsx
"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import poster from "@/assets/images/producto.webp";

const Scene = dynamic(() => import("@/components/three/scene"), { ssr: false, loading: () => null });

export function ProductHero() {
  const reduce = useReducedMotion();
  return (
    <div className="relative aspect-square" aria-label="Vista 3D del producto" role="img">
      <Image src={poster} alt="" fill className="object-contain" priority />
      {!reduce && <div className="absolute inset-0"><Scene /></div>}
    </div>
  );
}
```

## Reglas
- Imagen póster siempre (LCP, sin WebGL, reduced-motion).
- Modelos optimizados: `npx gltf-transform optimize in.glb out.glb --compress meshopt`.
- Pausa el render fuera de pantalla (`frameloop="demand"` + `invalidate()` o IntersectionObserver).
- Sincronizar con scroll: lee el progreso de un `ScrollTrigger` y aplícalo en `useFrame`.
- Prueba en un móvil de gama media; si baja de 50 fps, simplifica.
