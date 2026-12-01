import Link from "next/link";

export default function NotFound() {
  return (
    <div>
      <h1 className="text-[22px] font-semibold">Channel not found</h1>
      <p className="mt-2 text-[14px] text-muted">There&apos;s no channel with this ID in the scraped data.</p>
      <Link href="/channels" className="mt-4 inline-block text-[14px] text-signal hover:underline">
        Back to all channels
      </Link>
    </div>
  );
}
