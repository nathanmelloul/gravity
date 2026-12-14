import katex from "katex";
import { useEffect, useRef } from "react";
import "katex/dist/katex.min.css";

interface KatexProps {
  texExpression: string;
  className?: string;
}

export default function Katex({ texExpression, className = "" }: KatexProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      katex.render(texExpression, containerRef.current, {
        throwOnError: false,
      });
    }
  }, [texExpression]);

  return <div ref={containerRef} className={`inline-block ${className}`} />;
}