import { notFound } from "next/navigation";

// without this, unknown addresses get Next.js's stock 404 page
export default function UnknownPage() {
  notFound();
}
