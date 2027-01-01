import Link from "next/link";

export default function NotFound() {
  return (
    <section className="panel">
      <h1>Page not found</h1>
      <p>
        There is nothing at this address.{" "}
        <Link className="record" href="/">
          Go to the dashboard
        </Link>
      </p>
    </section>
  );
}
