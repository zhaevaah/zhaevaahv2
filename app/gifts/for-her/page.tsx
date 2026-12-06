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
  title: "Luxury Jewellery Gifts For Her | ZHAEVAAH",
  description:
    "Explore handcrafted fine diamond rings, bracelets, earrings, and heirloom jewellery gifts curated specially for her.",
};

export default function GiftsForHerPage() {
  return (
    <StoreProvider>
      <div className="min-h-screen flex flex-col bg-white text-[#1C1208] font-poppins selection:bg-[#B8933F]/20 selection:text-[#1C1208]">
        <TopBanner />
        <Header />
        <main className="flex-1">
          <GiftsPageContent initialRecipient="her" />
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
