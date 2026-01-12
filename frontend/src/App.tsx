import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import Dashboard from "./pages/Dashboard";
import Configuration from "./pages/Configuration";
import NewTest from "./pages/NewTest";
import TestRunning from "./pages/TestRunning";
import TestResults from "./pages/TestResults";
import TestCasesTable from "./pages/TestCasesTable";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/configuration" element={<Configuration />} />
            <Route path="/new-test" element={<NewTest />} />
            <Route path="/test-results/:id" element={<TestResults />} />
            <Route path="/test-results/:id/cases" element={<TestCasesTable />} />
          </Route>
          <Route path="/test-running" element={<TestRunning />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
