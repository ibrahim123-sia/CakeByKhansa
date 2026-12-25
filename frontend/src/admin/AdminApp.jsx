import { lazy } from "react";
import { Route, Routes } from "react-router-dom";
import AdminLayout from "./AdminLayout";
import Dashboard from "./Dashboard";

const Orders = lazy(() => import("./Orders"));
const OrderDetail = lazy(() => import("./OrderDetail"));
const Schedule = lazy(() => import("./Schedule"));
const MenuList = lazy(() => import("./MenuList"));
const ProductForm = lazy(() => import("./ProductForm"));
const Settings = lazy(() => import("./Settings"));
const Customers = lazy(() => import("./Customers"));
const Reviews = lazy(() => import("./Reviews"));
const Enquiries = lazy(() => import("./Enquiries"));

function NotFound() {
  return (
    <div className="py-24 text-center">
      <h1 className="text-4xl">Page not found</h1>
      <p className="mt-2 text-sm text-cocoa-500">That part of the studio doesn't exist.</p>
    </div>
  );
}

export default function AdminApp() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<Orders />} />
        <Route path="orders/:id" element={<OrderDetail />} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="menu" element={<MenuList />} />
        <Route path="menu/new" element={<ProductForm />} />
        <Route path="menu/:id" element={<ProductForm />} />
        <Route path="settings" element={<Settings />} />
        <Route path="customers" element={<Customers />} />
        <Route path="reviews" element={<Reviews />} />
        <Route path="enquiries" element={<Enquiries />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
