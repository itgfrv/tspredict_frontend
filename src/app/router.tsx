import { createBrowserRouter } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";
import CreateProjectPage from "../pages/CreateProjectPage";
import DatasetUploadPage from "../pages/DatasetUploadPage";
import LoginPage from "../pages/LoginPage";
import ProjectDetailsPage from "../pages/ProjectDetailsPage";
import ProjectsPage from "../pages/ProjectsPage";
import RegisterPage from "../pages/RegisterPage";
import DatasetDetailsPage from "../pages/DatasetDetailsPage";
import ModelsPage from "../pages/ModelsPage";
import CreateExperimentPage from "../pages/CreateExperimentPage";
import ExperimentDetailsPage from "../pages/ExperimentDetailsPage";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/register",
    element: <RegisterPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/projects",
        element: <ProjectsPage />,
      },
      {
        path: "/projects/new",
        element: <CreateProjectPage />,
      },
      {
        path: "/projects/:id",
        element: <ProjectDetailsPage />,
      },
      {
        path: "/projects/:projectId/datasets/upload",
        element: <DatasetUploadPage />,
      },
      {
        path: "/datasets/:datasetId",
        element: <DatasetDetailsPage />,
      },
      {
        path: "/models",
        element: <ModelsPage />,
      },
      {
        path: "/datasets/:datasetId/experiments/new",
        element: <CreateExperimentPage />,
      },
      {
        path: "/experiments/:experimentId",
        element: <ExperimentDetailsPage />,
      },
    ],
  },
  {
    path: "*",
    element: <LoginPage />,
  },
]);