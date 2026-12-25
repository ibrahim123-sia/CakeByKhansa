import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Layout from "./components/layout/Layout";
import Home from "./pages/Home";
import { PageLoader } from "./components/ui";
import { fetchCart, fetchConfig, fetchMe, logout } from "./store/slices";
import { clearAgentLocal, fetchAgentStatus } from "./store/agentSlice";

const Menu = lazy(() => import("./pages/Menu"));
const Product = lazy(() => import("./pages/Product"));
const CustomCake = lazy(() => import("./pages/CustomCake"));
const Gallery = lazy(() => import("./pages/Gallery"));
const About = lazy(() => import("./pages/About"));
const Classes = lazy(() => import("./pages/Classes"));
const Contact = lazy(() => import("./pages/Contact"));
const Faq = lazy(() => import("./pages/Faq"));
const Policies = lazy(() => import("./pages/Policies"));
const Checkout = lazy(() => import("./pages/Checkout"));
const OrderPage = lazy(() => import("./pages/OrderPage"));
const Track = lazy(() => import("./pages/Track"));
const Account = lazy(() => import("./pages/Account"));
const Auth = lazy(() => import("./pages/Auth"));
const NotFound = lazy(() => import("./pages/NotFound"));
const AdminApp = lazy(() => import("./admin/AdminApp"));

function RequireAdmin({ children }) {
  const user = useSelector((s) => s.auth.user);
  const location = useLocation();
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const dispatch = useDispatch();
  const token = useSelector((s) => s.auth.token);

  useEffect(() => {
    dispatch(fetchConfig());
    dispatch(fetchAgentStatus());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchCart());
    if (token) dispatch(fetchMe());
  }, [dispatch, token]);

  useEffect(() => {
    const onExpired = () => {
      dispatch(logout());
      dispatch(clearAgentLocal());
    };
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, [dispatch]);

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route
          path="/admin/*"
          element={
            <RequireAdmin>
              <AdminApp />
            </RequireAdmin>
          }
        />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="menu" element={<Menu />} />
          <Route path="cakes/:slug" element={<Product />} />
          <Route path="custom-cake" element={<CustomCake />} />
          <Route path="gallery" element={<Gallery />} />
          <Route path="about" element={<About />} />
          <Route path="classes" element={<Classes />} />
          <Route path="contact" element={<Contact />} />
          <Route path="faq" element={<Faq />} />
          <Route path="policies" element={<Policies />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="orders/:ref" element={<OrderPage />} />
          <Route path="track" element={<Track />} />
          <Route path="account/*" element={<Account />} />
          <Route path="login" element={<Auth mode="login" />} />
          <Route path="register" element={<Auth mode="register" />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
