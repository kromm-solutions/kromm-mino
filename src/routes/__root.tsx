import {
  HeadContent,
  Link,
  Scripts,
  createRootRoute,
  type ErrorComponentProps,
} from "@tanstack/react-router"
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools"
import { TanStackDevtools } from "@tanstack/react-devtools"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { AlertTriangle, RotateCw } from "lucide-react"

import { ThemeProvider } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import { Toaster } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import {
  Frame,
  FrameDescription,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"

import appCss from "../styles.css?url"

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutos
      retry: 1,
    },
  },
})

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: "Krommmino",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  errorComponent: RootErrorBoundary,
  notFoundComponent: () => (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <Frame spacing="sm" className="w-full max-w-md">
        <FramePanel className="grid gap-4">
          <IconTile variant="frame" size="lg" aria-hidden="true">
            <AlertTriangle />
          </IconTile>
          <div className="grid gap-1">
            <FrameTitle className="text-lg">Página no encontrada</FrameTitle>
            <FrameDescription>
              La ruta solicitada no existe o fue movida.
            </FrameDescription>
          </div>
          <Button render={<Link to="/" />} className="w-fit">
            Volver al inicio
          </Button>
        </FramePanel>
      </Frame>
    </main>
  ),
  shellComponent: RootDocument,
})

function RootErrorBoundary({ error, reset }: ErrorComponentProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <Frame spacing="sm" className="w-full max-w-md">
        <FramePanel className="grid gap-4">
          <IconTile
            variant="soft"
            size="lg"
            className="text-destructive"
            aria-hidden="true"
          >
            <AlertTriangle />
          </IconTile>
          <div className="grid gap-1">
            <FrameTitle className="text-lg">
              Ocurrió un problema inesperado
            </FrameTitle>
            <FrameDescription>
              {error instanceof Error && error.message
                ? error.message
                : "No se pudo mostrar esta vista correctamente."}
            </FrameDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={reset}>
              <RotateCw aria-hidden="true" />
              Reintentar
            </Button>
            <Button variant="outline" render={<Link to="/" />}>
              Ir al panel
            </Button>
          </div>
        </FramePanel>
      </Frame>
    </main>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <HeadContent />
      </head>
      <body>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <TooltipProvider>
              <Toaster>{children}</Toaster>
            </TooltipProvider>
          </ThemeProvider>
          <TanStackDevtools
            config={{
              position: "bottom-right",
            }}
            plugins={[
              {
                name: "Tanstack Router",
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
          <Scripts />
        </QueryClientProvider>
      </body>
    </html>
  )
}
