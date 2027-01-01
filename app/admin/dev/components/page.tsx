import { notFound } from "next/navigation";
import { AdminComponentGallery } from "@/components/admin/dev/AdminComponentGallery";

export default function AdminDevComponentsPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <AdminComponentGallery />;
}
