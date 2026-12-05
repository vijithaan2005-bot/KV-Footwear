/* Invisible marker covering a home-page section. It tells the 3D scene (animations/HeroScene.jsx) that the shoe should
   dock on this side of the section and which colourway it should have there. Copy stays on the opposite side. */
export default function StageLane({ variant = 0, side = 'right' }) {
  return <div aria-hidden data-stage="shoe" data-variant={variant} data-side={side} className="pointer-events-none absolute inset-0" />;
}
