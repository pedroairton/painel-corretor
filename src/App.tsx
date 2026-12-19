import "./App.scss";
import {
  createBrowserRouter,
  Navigate,
  redirect,
  RouterProvider,
} from "react-router-dom";
import { Home } from "./pages/Home/Home";
import { Login } from "./pages/Login/Login";
import { Layout } from "./components/Layout/Layout";
import { authService } from "./services/auth.service";
import Erro from "./pages/Erro/Erro";
import { ConfigProvider } from "antd";
import { ColdList } from "./pages/ColdList/ColdList";

function App() {
  const router = createBrowserRouter([
    {
      path: "/login",
      element: <Login />,
      loader: async () => {
        const token = localStorage.getItem("auth_token");
        if (token) {
          try {
            await authService.me();
            return redirect("/home");
          } catch (error: any) {
            if (error.response && error.response.status === 401) {
              console.log("Usuário Não autenticado");
              localStorage.removeItem("auth_token");
            }
          }
        }
        return null;
      },
    },
    {
      path: "/",
      element: <Layout />,
      loader: async () => {
        const token = localStorage.getItem("auth_token");
        if (!token) {
          return redirect("/login");
        }
        try {
          await authService.me();
        } catch (error: any) {
          if (error.response && error.response.status === 401) {
            console.log("Usuário Não autenticado");
            localStorage.removeItem("auth_token");
            return redirect("/login");
          } else if (!error.response || error.response.status === 500) {
            return redirect("/erro");
          }
        }
        return null;
      },
      children: [
        {
          index: true,
          element: <Navigate to="/home" replace={true}></Navigate>,
        },
        {
          path: "/home",
          element: <Home></Home>,
        },
        {
          path: "/lista-fria",
          element: <ColdList></ColdList>,
        },
        {
          path: "*",
          element: <Navigate to="/home" replace={true}></Navigate>,
        },
        {
          path: "/erro",
          element: <Erro />,
        },
      ],
    },
  ]);
  return (
    <>
      <ConfigProvider
        theme={{
          components: {
            Button: {
              colorPrimary: "#143e2e",
              colorPrimaryHover: "#227958",
            },
            Input: {
              colorPrimary: "#143e2e",
              colorPrimaryHover: "#227958",
            },
            Select: {
              colorPrimary: "#143e2e",
              colorPrimaryHover: "#227958",
            },
            Checkbox: {
              colorPrimary: "#143e2e",
              colorPrimaryHover: "#227958",
            },
            Radio: {
              colorPrimary: "#143e2e",
              colorPrimaryHover: "#227958",
            },
            Switch: {
              colorPrimary: "#143e2e",
              colorPrimaryHover: "#227958",
            },
            InputNumber: {
              colorPrimary: "#143e2e",
              colorPrimaryHover: "#227958",
            }, 
          },
        }}
      >
        <RouterProvider router={router} />
      </ConfigProvider>
    </>
  );
}

export default App;
