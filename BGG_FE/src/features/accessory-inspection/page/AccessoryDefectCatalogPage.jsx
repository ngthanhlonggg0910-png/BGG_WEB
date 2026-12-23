import MainLayout from "../../../layouts/MainLayout/MainLayout";
import AccessoryDefectCatalogPanel from "../components/AccessoryDefectCatalogPanel";

export default function AccessoryDefectCatalogPage() {
  return (
    <MainLayout
      screenTitle="Danh mục lỗi phụ liệu"
      headerBackTo="/accessory-inspection"
    >
      <main className="min-h-full bg-egmf-surface px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        <div className="mx-auto w-full max-w-4xl">
          <AccessoryDefectCatalogPanel />
        </div>
      </main>
    </MainLayout>
  );
}
