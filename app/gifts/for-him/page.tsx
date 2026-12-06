import TopBanner from "../../../components/TopBanner";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import GiftsPageContent from "../../../components/GiftsPageContent";
import CartDrawer from "../../../components/CartDrawer";
import QuickViewModal from "../../../components/QuickViewModal";
import SearchModal from "../../../components/SearchModal";
import Toast from "../../../components/Toast";
import { StoreProvider } from "../../../context/StoreContext";

export const metadata = {
  title: "Luxury Jewellery Gifts For Him | ZHAEVAAH",
  description:
    "Explore signature men's diamond signet rings, kadas, chains, and fine platinum gifts curated specially for him.",
};

export default function GiftsForHimPage() {
  return (
    <StoreProvider>
      <div className="min-h-screen flex flex-col bg-white text-[#1C1208] font-poppins selection:bg-[#B8933F]/20 selection:text-[#1C1208]">
        <TopBanner />
        <Header />
        <main className="flex-1">
          <GiftsPageContent initialRecipient="him" />
        </main>
        <Footer />
        <CartDrawer />
        <QuickViewModal />
        <SearchModal />
        <Toast />
      </div>
    </StoreProvider>
  );
}
