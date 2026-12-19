import React, { useEffect, useRef } from 'react';
import { drawCarShowroom, ShowroomViewAngle } from '../game/carRenderer';
import { CarCustomisation, CarSpec } from '../game/types';

interface CarShowcaseCanvasProps {
  car: CarSpec;
  custom: CarCustomisation;
  angle?: ShowroomViewAngle;
  className?: string;
}

export const CarShowcaseCanvas: React.FC<CarShowcaseCanvasProps> = ({
  car,
  custom,
  angle = 'side',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const renderFrame = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(200, Math.round(rect.width * dpr));
      const targetH = Math.max(120, Math.round(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      drawCarShowroom(ctx, rect.width, rect.height, car, custom, angle, (now - start) / 1000);
      ctx.restore();

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [car, custom, angle]);

  return <canvas ref={canvasRef} className={`w-full h-full block ${className}`} />;
};
