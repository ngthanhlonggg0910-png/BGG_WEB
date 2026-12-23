import React, { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import { hasValidSession } from "../shared/auth/session";

import Login from "../features/auth/pages/LoginPage";
import Home from "../features/home/pages/HomePage";
import AccountInfo from "../features/account/pages/AccountInfoPage";
import WarehouseList from "../features/warehouse/pages/WarehouseListPage";
import MaterialLocationUpdate from "../features/material-location/pages/MaterialLocationUpdatePage";
import PickingOrderList from "../features/picking-order/pages/PickingOrderList";
import PickingOrderDetail from "../features/picking-order/pages/PickingOrderDetail";
import PickingOrderScan from "../features/picking-order/pages/PickingOrderScan";
import PickingOrderMaterialList from "../features/picking-order/pages/PickingOrderMaterialList";
import FabricInspectionList from "../features/fabric-inspection/pages/FabricInspectionList";
import FabricInspectionRollListPage from "../features/fabric-inspection/pages/FabricInspectionRollList";
import ProductionOrderListPage from "../features/production-order/pages/ProductionOrderListPage";
import ProductionOrderBookingPage from "../features/production-order/pages/ProductionOrderBookingPage";
import ProductionOrderDetailPage from "../features/production-order/pages/ProductionOrderDetailPage";
import MappingOptionPage from "../features/mapping-qr/pages/MappingOptionPage";
import RawMaterialRollQrPage from "../features/mapping-qr/pages/RawMaterialRollQrPage";
import MappingQrListPage from "../features/mapping-qr/pages/MappingQrListPage";
import MappingQrBarcodePage from "../features/mapping-qr/pages/MappingQrBarcodePage";
import InspectionDetailPage from "../features/mapping-qr/pages/InspectionDetailPage";
import MappingQrMaterialDetailPage from "../features/mapping-qr/pages/MappingQrMaterialDetailPage";
import AccessoryPickingPage from "../features/picking-order/pages/AccessoryPickingPage";
import AccessoryInspectionListPage from "../features/accessory-inspection/page/AccessoryInspectionListPage";
import AccessoryQualityInspectionPage from "../features/accessory-inspection/page/AccessoryQualityInspectionPage";
import AccessoryDefectCatalogPage from "../features/accessory-inspection/page/AccessoryDefectCatalogPage";
import MaterialReceiptListPage from "../features/material-receipt/pages/MaterialReceiptListPage";
import MaterialReceiptDetailPage from "../features/material-receipt/pages/MaterialReceiptDetailPage";
import SampleInspectionPage from "../features/technical-department/pages/SampleInspectionPage";
import CuttingManagementPage from "../features/cutting-management/pages/CuttingManagementPage";
import CuttingDetailPage from "../features/cutting-management/pages/CuttingDetailPage";
import FabricSplicingChainPage from "../features/cutting-management/pages/FabricSplicingChainPage";
import FabricSplicingPage from "../features/cutting-management/pages/FabricSplicingPage";
import SampleInspectionDefectPanel from "../features/technical-department/pages/SampleInspectionDefectPanel";
import SampleChecklistPage from "../features/technical-department/pages/SampleChecklistPage";
import SampleMeasurementPage from "../features/technical-department/pages/SampleMeasurementPage";
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return null;
}

// Kiểm tra user đã đăng nhập chưa
function PrivateRoute({ children }) {
  const location = useLocation();

  if (!hasValidSession()) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ returnTo: location.pathname + location.search }}
      />
    );
  }

  return children;
}

// Khi mở app tại "/"
function StartRoute() {
  if (hasValidSession()) {
    return <Navigate to="/home" replace />;
  }

  return <Navigate to="/login" replace />;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {/* Mở app */}
        <Route path="/" element={<StartRoute />} />

        {/* Login không cần bảo vệ */}
        <Route path="/login" element={<Login />} />

        {/* Các trang phải đăng nhập */}
        <Route
          path="/home"
          element={
            <PrivateRoute>
              <Home />
            </PrivateRoute>
          }
        />

        {/* SOẠN HÀNG */}
        <Route
          path="/picking-orders"
          element={
            <PrivateRoute>
              <PickingOrderList />
            </PrivateRoute>
          }
        />

        <Route
          path="/accessory-picking"
          element={
            <PrivateRoute>
              <AccessoryPickingPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/picking-order-detail"
          element={
            <PrivateRoute>
              <PickingOrderDetail />
            </PrivateRoute>
          }
        />

        <Route
          path="/picking-order-scan"
          element={
            <PrivateRoute>
              <PickingOrderScan />
            </PrivateRoute>
          }
        />

        <Route
          path="/picking-order-materials"
          element={
            <PrivateRoute>
              <PickingOrderMaterialList />
            </PrivateRoute>
          }
        />

        <Route
          path="/production-orders"
          element={
            <PrivateRoute>
              <ProductionOrderListPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/material-orders"
          element={
            <PrivateRoute>
              <ProductionOrderListPage initialTab="ddh" />
            </PrivateRoute>
          }
        />

        <Route
          path="/cancelled-material-orders"
          element={
            <PrivateRoute>
              <ProductionOrderListPage initialTab="ddh_huy" />
            </PrivateRoute>
          }
        />

        <Route
          path="/production-order-detail"
          element={
            <PrivateRoute>
              <ProductionOrderDetailPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/production-order-booking"
          element={
            <PrivateRoute>
              <ProductionOrderBookingPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/material-receipts"
          element={
            <PrivateRoute>
              <MaterialReceiptListPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/material-receipts/:phieuSoanHangId"
          element={
            <PrivateRoute>
              <MaterialReceiptDetailPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/infor"
          element={
            <PrivateRoute>
              <AccountInfo />
            </PrivateRoute>
          }
        />

        <Route
          path="/warehouse"
          element={
            <PrivateRoute>
              <WarehouseList />
            </PrivateRoute>
          }
        />

        <Route
          path="/material-location-update"
          element={
            <PrivateRoute>
              <MaterialLocationUpdate />
            </PrivateRoute>
          }
        />

        <Route
          path="/fabric-inspection"
          element={
            <PrivateRoute>
              <FabricInspectionList />
            </PrivateRoute>
          }
        />

        <Route
          path="/fabric-inspection/:pkvId/rolls"
          element={
            <PrivateRoute>
              <FabricInspectionRollListPage />
            </PrivateRoute>
          }
        />

        {/* //Maping QR */}
        <Route
          path="/mapping-qr-option"
          element={
            <PrivateRoute>
              <MappingOptionPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/mapping-qr-raw-material"
          element={
            <PrivateRoute>
              <RawMaterialRollQrPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/mapping-qr-list"
          element={
            <PrivateRoute>
              <MappingQrListPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/mapping-qr-barcode"
          element={
            <PrivateRoute>
              <MappingQrBarcodePage />
            </PrivateRoute>
          }
        />

        <Route
          path="/mapping-qr-detail/:PGDId"
          element={
            <PrivateRoute>
              <InspectionDetailPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/mapping-qr/material-detail/:ctpgdId"
          element={
            <PrivateRoute>
              <MappingQrMaterialDetailPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/accessory-inspection"
          element={
            <PrivateRoute>
              <AccessoryInspectionListPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/accessory-quality-inspection"
          element={
            <PrivateRoute>
              <AccessoryQualityInspectionPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/accessory-defect-catalog"
          element={
            <PrivateRoute>
              <AccessoryDefectCatalogPage />
            </PrivateRoute>
          }
        />

        {/* PHÒNG KỸ THUẬT */}
        <Route
          path="/technical-department"
          element={
            <PrivateRoute>
              <SampleInspectionPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/sample-checklist"
          element={
            <PrivateRoute>
              <SampleChecklistPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/sample-measurement"
          element={
            <PrivateRoute>
              <SampleMeasurementPage />
            </PrivateRoute>
          }
        />

        {/* CUTTING */}
        <Route
          path="/cutting-management"
          element={
            <PrivateRoute>
              <CuttingManagementPage />
            </PrivateRoute>
          }
        />

        <Route
          path="cutting-detail/:id"
          element={
            <PrivateRoute>
              <CuttingDetailPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/fabric-splicing"
          element={
            <PrivateRoute>
              <FabricSplicingPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/fabric-splicing-chain/:id"
          element={
            <PrivateRoute>
              <FabricSplicingChainPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/sample-inspection/defects"
          element={
            <PrivateRoute>
              <SampleInspectionDefectPanel />
            </PrivateRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
