
import { Outlet } from 'react-router-dom';
import Sidebar from '../Components/SidebarAdmin/Sidebar';
import Navbar from '../Components/NavbarAdmin/Navbar';
import './MainLayout.css';

const MainLayout = () => {
  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="main-content">
        <Navbar />
        <div className="page-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default MainLayout;