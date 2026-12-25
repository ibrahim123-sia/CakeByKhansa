import { Link } from "react-router-dom";
import { CakeMark } from "../components/ui";
import { useSeo } from "../hooks";

export default function NotFound() {
  useSeo({ title: "Page not found", noindex: true });
  return (
    <section className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <CakeMark className="h-24 w-24 motion-safe:animate-floaty" />
      <p className="eyebrow mt-8">Error 404</p>
      <h1 className="mt-3 text-display-md">
        This slice is <span className="script">missing</span>
      </h1>
      <p className="mt-3 max-w-md text-cocoa-500">The page you were looking for has been eaten (or never existed). Let's get you back to the good stuff.</p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="btn-primary">
          Home
        </Link>
        <Link to="/menu" className="btn-outline">
          Browse the menu
        </Link>
      </div>
    </section>
  );
}
