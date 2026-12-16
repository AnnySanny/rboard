import {
  lazy,
  Suspense,
} from "react";

import {
  BrowserRouter,
  Route,
  Routes,
} from "react-router-dom";
import ScrollToTop from "./components/system/ScrollToTop";
import PageSEO from "./components/system/PageSEO";
// Звичайні імпорти
import Home from "./pages/public/Home";
import ProtectedAdminRoute from "./components/protectedRoute/ProtectedAdminRoute";
import ProtectedPartnerRoute from "./components/protectedRoute/ProtectedPartnerRoute";
import { ChatNotificationsProvider } from "./context/ChatNotificationsContext";
import { ContestProvider } from "./context/ContestContext";
import UserPresenceTracker from "./components/system/UserPresenceTracker";
import UserAccessWatcher from "./components/system/UserAccessWatcher";
import NetworkStatus from "./components/system/NetworkStatus";
import AdminRealEstateEdit from "./pages/admin/listings/AdminRealEstateEdit";
import AdminProductEdit from "./pages/admin/listings/AdminProductEdit";
// Публічні сторінки
const About = lazy(() =>
  import("./pages/public/About")
);
const Partners = lazy(() =>
  import("./pages/public/Partners")
);
const Contest = lazy(() =>
  import("./pages/public/Contest")
);
const Contacts = lazy(() =>
  import("./pages/public/Contacts")
);

const AdminLogin = lazy(() =>
  import("./pages/auth/AdminLogin")
);

const AccessDenied = lazy(() =>
  import("./pages/errors/AccessDenied")
);
const NotFound = lazy(() =>
  import("./pages/errors/NotFound")
);
const CreateListing = lazy(() =>
  import("./pages/listings/CreateListing")
);

const Rules = lazy(() =>
  import("./pages/public/Rules")
);

const Help = lazy(() =>
  import("./pages/public/Help")
);
const Fundraisers = lazy(() =>
  import("./pages/public/Fundraisers")
);


const UserListings = lazy(() =>
  import("./pages/user/UserListings")
);
const UserChats = lazy(() =>
  import("./pages/user/UserChats")
);
const UserProfile = lazy(() =>
  import("./pages/user/UserProfile")
);
const UserSettings = lazy(() =>
  import("./pages/user/UserSettings")
);

const EditListing = lazy(() =>
  import("./pages/user/EditListing")
);

// Компоненти адміністративної панелі
const AdminLayout = lazy(() =>
  import("./components/admin/layout/AdminLayout")
);

// Сторінки адміністративної панелі
const Dashboard = lazy(() =>
  import("./pages/admin/Dashboard")
);

const AdminListings = lazy(() =>
  import("./pages/admin/listings/AdminListings")
);

const AdminUsers = lazy(() =>
  import("./pages/admin/users/AdminUsers")
);
const AdminPartners = lazy(() =>
  import("./pages/admin/users/AdminPartners")
);


const AdminChats = lazy(() =>
  import("./pages/admin/users/AdminChats")
);
const AdminListingViews = lazy(() =>
  import("./pages/admin/analytics/AdminListingViews")
);
const AdminContacts = lazy(() =>
  import("./pages/admin/users/AdminContacts")
);
const AdminFundraisers = lazy(() =>
  import("./pages/admin/content/AdminFundraisers")
);
const AdminCreateListing = lazy(() =>
  import("./pages/admin/listings/AdminCreateListing")
);

const AdminNews = lazy(() =>
  import("./pages/admin/content/AdminNews")
);

const AdminLogs = lazy(() =>
  import("./pages/admin/system/AdminLogs")
);

const AdminTouristPlaces = lazy(() =>
  import("./pages/admin/content/AdminTouristPlaces")
);

const AdminStatistics = lazy(() =>
  import("./pages/admin/analytics/AdminStatistics")
);
const AdminFinances = lazy(() =>
  import("./pages/admin/analytics/AdminFinances")
);
const AdminEditListing = lazy(() =>
  import("./pages/admin/listings/AdminEditListing")
);

const AdminSite = lazy(() =>
  import("./pages/admin/system/AdminSite")
);
const AdminContest = lazy(() =>
  import("./pages/admin/content/AdminContest")
);
// Сторінки партнерів
const PartnerDashboard = lazy(() =>
  import("./pages/partners/PartnerDashboard")
);
const CreateRealEstateListing = lazy(() =>
  import("./pages/partners/realEstate/CreateRealEstateListing")
);
const CreateProductListing = lazy(() =>
  import("./pages/partners/retail/CreateProductListing")
);
const EditProductListing = lazy(() =>
  import("./pages/partners/retail/EditProductListing")
);
const EditRealEstateListing = lazy(() =>
  import("./pages/partners/realEstate/EditRealEstateListing")
);
const App = () => {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <NetworkStatus />
      <UserAccessWatcher>
        <UserPresenceTracker />
        <ChatNotificationsProvider>
          <ContestProvider>
            <Suspense fallback={null}>
              <PageSEO />
              <Routes>

                {/* ==============================
              ПУБЛІЧНІ СТОРІНКИ
          ============================== */}

                <Route
                  path="/"
                  element={<Home />}
                />

                <Route
                  path="/listing/:listingId"
                  element={<Home />}
                />

                <Route
                  path="/category/:categorySlug"
                  element={<Home />}
                />

                <Route
                  path="/about"
                  element={<About />}
                />
                <Route
                  path="/partners"
                  element={<Partners />}
                />
                <Route
                  path="/contest"
                  element={<Contest />}
                />
                <Route
                  path="/contacts"
                  element={<Contacts />}
                />

                <Route
                  path="/rules"
                  element={<Rules />}
                />

                <Route
                  path="/help"
                  element={<Help />}
                />
                <Route
                  path="/fundraisers"
                  element={<Fundraisers />}
                />
                <Route
                  path="/create-listing"
                  element={<CreateListing />}
                />

                <Route
                  path="/admin-login"
                  element={<AdminLogin />}
                />

                {/* Сторінка відмови в доступі */}

                <Route
                  path="/403"
                  element={<AccessDenied />}
                />

                {/* ==============================
              СТОРІНКИ КОРИСТУВАЧА
          ============================== */}

                {/* Мої оголошення */}
                <Route
                  path="/user/listings"
                  element={

                    <UserListings />

                  }
                />

                {/* Чати */}
                <Route
                  path="/user/chats"
                  element={

                    <UserChats />

                  }
                />

                {/* Власний профіль */}
                <Route
                  path="/user/profile"
                  element={

                    <UserProfile />

                  }
                />
                {/* Публічний профіль за UID */}
                <Route
                  path="/user/:uid"
                  element={<UserProfile />}
                />

                {/* Налаштування акаунта */}
                <Route
                  path="/user/settings"
                  element={

                    <UserSettings />

                  }
                />

                {/* Редагування оголошення */}
                <Route
                  path="/user/listings/:listingId/edit"
                  element={

                    <EditListing />

                  }
                />
                {/* ==============================
              СТОРІНКИ ПАРТНЕРІВ
          ============================== */}
                {/* Партнерський кабінет */}

                <Route
                  path="/user/partner"
                  element={
                    <ProtectedPartnerRoute>
                      {(partnerType) => (
                        <PartnerDashboard
                          partnerType={partnerType}
                        />
                      )}
                    </ProtectedPartnerRoute>
                  }
                />

                <Route
                  path="/user/partner/create/real-estate"
                  element={
                    <ProtectedPartnerRoute requiredType="real_estate">
                      <CreateRealEstateListing />
                    </ProtectedPartnerRoute>
                  }
                />

                <Route
                  path="/user/partner/edit/real-estate/:listingId"
                  element={
                    <ProtectedPartnerRoute requiredType="real_estate">
                      <EditRealEstateListing />
                    </ProtectedPartnerRoute>
                  }
                />

                <Route
                  path="/user/partner/create/retail"
                  element={
                    <ProtectedPartnerRoute requiredType="retail">
                      <CreateProductListing />
                    </ProtectedPartnerRoute>
                  }
                />
                <Route
                  path="/user/partner/edit/retail/:listingId"
                  element={
                    <ProtectedPartnerRoute requiredType="retail">
                      <EditProductListing />
                    </ProtectedPartnerRoute>
                  }
                />


                {/* ==============================
              ЗАХИЩЕНА АДМІН-ПАНЕЛЬ
          ============================== */}

                <Route
                  path="/dashboard"
                  element={
                    <ProtectedAdminRoute>
                      <AdminLayout />
                    </ProtectedAdminRoute>
                  }
                >

                  {/* Головна сторінка адмін-панелі */}

                  <Route
                    index
                    element={<Dashboard />}
                  />

                  {/* Керування оголошеннями */}

                  <Route
                    path="listings"
                    element={<AdminListings />}
                  />

                  <Route
                    path="listings/:listingId/edit"
                    element={<AdminEditListing />}
                  />
                  <Route
                    path="listings/:listingId/edit/real-estate"
                    element={<AdminRealEstateEdit />}
                  />
                  <Route
                    path="listings/:listingId/edit/retail"
                    element={<AdminProductEdit />}
                  />
                  <Route
                    path="admin-create-listing"
                    element={<AdminCreateListing />}
                  />
                  <Route
                    path="users/:uid"
                    element={<UserProfile adminView />}
                  />
                  {/* Новини */}

                  <Route
                    path="news"
                    element={<AdminNews />}
                  />

                  {/* Логи */}
                  {/* Збори */}

                  <Route
                    path="fundraisers"
                    element={<AdminFundraisers />}
                  />
                  {/* Управління конкурсом */}

                  <Route
                    path="contest"
                    element={<AdminContest />}
                  />

                  <Route
                    path="logs"
                    element={<AdminLogs />}
                  />

                  {/* Туристичні місця */}

                  <Route
                    path="tourist-places"
                    element={<AdminTouristPlaces />}
                  />
                  <Route
                    path="listing-views"
                    element={<AdminListingViews />}
                  />
                  <Route
                    path="chats"
                    element={<AdminChats />}
                  />
                  {/* Статистика */}

                  <Route
                    path="statistics"
                    element={<AdminStatistics />}
                  />
                  <Route
                    path="finances"
                    element={<AdminFinances />}
                  />
                  {/* Керування користувачами */}

                  <Route
                    path="users"
                    element={<AdminUsers />}
                  />
                  <Route
                    path="partners"
                    element={<AdminPartners />}
                  />
                  {/* Головна сайту */}

                  <Route
                    path="site"
                    element={<AdminSite />}
                  />

                  {/* Повідомлення з форми
                зворотного зв'язку */}

                  <Route
                    path="contacts"
                    element={<AdminContacts />}
                  />

                </Route>

                {/* ==============================
              НЕВІДОМА АДРЕСА
          ============================== */}

                <Route
                  path="*"
                  element={<NotFound />}
                />

              </Routes>
            </Suspense>
          </ContestProvider>
        </ChatNotificationsProvider>
      </UserAccessWatcher>
    </BrowserRouter>
  );
};

export default App;