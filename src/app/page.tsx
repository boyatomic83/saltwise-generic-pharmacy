import { Storefront } from "@/components/Storefront";
import { ToastProvider } from "@/components/ui/Toast";

export default function Home() {
  return (
    <ToastProvider>
      <Storefront />
    </ToastProvider>
  );
}
