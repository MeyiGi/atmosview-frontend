/**
 * app/(dashboard)/layout.tsx
 *
 * Full-screen shell for all map and log pages.
 * No sidebar — the map IS the interface.
 */

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#04080e]">
      {children}
    </div>
  );
}
