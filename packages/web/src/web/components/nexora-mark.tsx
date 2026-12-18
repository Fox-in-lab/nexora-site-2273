import { nexoraGeometry } from '../lib/brand-geometry';

export function NexoraMark({ className = '' }: { className?: string }) {
  // Inline SVG is required to animate the individual brand strokes.
  // eslint-disable-next-line jsx-a11y/prefer-tag-over-role
  return <svg className={`nexora-mark ${className}`} viewBox="0 0 640 96" role="img" aria-label="Nexora">
    <g className="mark-extrusion" transform="translate(3 5)" aria-hidden="true">
      {nexoraGeometry.map(({ d, kind }) => <path key={d} d={d} className={`mark-depth mark-depth-${kind}`} />)}
    </g>
    {nexoraGeometry.map(({ d, kind, index }) => <path key={d} d={d} className={kind === 'letter' ? `mark-letter mark-letter-${index}` : kind === 'triangle' ? 'mark-triangle' : `mark-cross mark-${kind}`} pathLength="1" />)}
  </svg>;
}