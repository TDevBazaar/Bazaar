import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { ScrollToTopButton } from "@/components/store/ScrollToTopButton";
import { StoreSubNav } from "@/components/store/StoreSubNav";

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="bg-zinc-950 px-4 py-1 text-center text-[10.5px] font-medium tracking-[0.22em] text-white/90">
        TIENDA DE TECNOLOGÍA · PEDIDOS POR WHATSAPP
      </div>
      <Navbar sticky={false} />
      <StoreSubNav />
      <main className="flex-1">{children}</main>
      <Footer />
      <ScrollToTopButton />
    </div>
  );
}
