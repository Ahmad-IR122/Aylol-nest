import { notFound } from "next/navigation";

/** Unknown storefront URLs answer 404 inside the store layout. */
export default function UnknownPage() {
  notFound();
}
