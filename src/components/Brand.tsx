interface BrandProps {
  compact?: boolean;
}

export function Brand({ compact = false }: BrandProps) {
  return (
    <div className={`brand ${compact ? 'brand--compact' : ''}`}>
      <span className="brand__mark" aria-hidden="true">
        <span className="brand__core" />
        <span className="brand__ray brand__ray--one" />
        <span className="brand__ray brand__ray--two" />
        <span className="brand__ray brand__ray--three" />
      </span>
      <span className="brand__word">
        <strong>流明</strong>
        <span>LUMEN</span>
      </span>
    </div>
  );
}
