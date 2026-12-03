import { getCurrentUser } from "@/server/auth/session";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { Storefront } from "@/components/Storefront";
import { ToastProvider } from "@/components/ui/Toast";

export default function Home() {
  // Not awaited: the catalogue prerenders instantly and user-specific UI streams in.
  const userPromise = getCurrentUser();

  return (
    <AuthProvider userPromise={userPromise}>
      <ToastProvider>
        <Storefront />
      </ToastProvider>
    </AuthProvider>
  );
}
