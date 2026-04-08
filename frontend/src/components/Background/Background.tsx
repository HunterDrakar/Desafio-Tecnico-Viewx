export default function Background() {
  return (
    <div
      className="fixed inset-0 -z-10 animate-mesh-drift bg-bg-deep
        [background:radial-gradient(ellipse_60%_50%_at_10%_20%,rgba(255,107,74,0.06)_0%,transparent_60%),radial-gradient(ellipse_50%_60%_at_90%_80%,rgba(0,184,122,0.04)_0%,transparent_60%),radial-gradient(ellipse_40%_40%_at_50%_10%,rgba(186,53,105,0.04)_0%,transparent_50%),var(--color-bg-deep)]
        [background-size:200%_200%]
        after:absolute after:inset-0
        after:[background-image:radial-gradient(circle_at_center,rgba(255,255,255,0.015)_1px,transparent_1px)]
        after:[background-size:24px_24px] after:pointer-events-none after:content-['']"
      aria-hidden="true"
    />
  );
}
