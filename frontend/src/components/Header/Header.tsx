export default function Header() {
  return (
    <header className="text-center pt-16 pb-8 px-6 animate-fade-in-up">
      <h1
        className="font-sans font-bold leading-none mb-2 tracking-tight
          text-[clamp(48px,8vw,72px)]
          bg-gradient-to-br from-accent to-accent-ring bg-clip-text text-transparent"
      >
        VIEWX
      </h1>
      <p className="font-sans text-[15px] text-text-tertiary tracking-widest uppercase">
        Short-form Video Intelligence
      </p>
    </header>
  );
}
