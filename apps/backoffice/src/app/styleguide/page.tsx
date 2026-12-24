'use client';

// Living style guide for developers. Its sample texts are not part of the product, so they are not translated.
import {
  Alert,
  Badge,
  BRAND_PRESETS,
  Button,
  Card,
  contrastWithWhite,
  DEFAULT_BRAND,
  Field,
  Input,
  isHexColor,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  buttonVariants,
  PageHeader,
  SectionTitle,
  Select,
  StatCard,
  Table,
  TableBody,
  TableHead,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Td,
  Text,
  Textarea,
  Th,
} from '@cityinsight/ui';
import { useEffect, useState } from 'react';
import { AppShell } from '../app-shell';
import { useSession } from '../session';

const COLORS = [
  ['primary', 'bg-primary', 'Color del ayuntamiento'],
  ['primary-soft', 'bg-primary-soft', 'Fondo de selección'],
  ['ink', 'bg-ink', 'Texto'],
  ['muted', 'bg-muted', 'Texto secundario'],
  ['control', 'bg-control', 'Borde de campos'],
  ['line', 'bg-line', 'Separadores'],
  ['subtle', 'bg-subtle', 'Fondo de menú'],
  ['danger', 'bg-danger', 'Error'],
  ['warning', 'bg-warning', 'Aviso'],
  ['success', 'bg-success', 'Correcto'],
] as const;

const SPACING = [
  ['gap-1.5', 'w-1.5', '6 px', 'Etiqueta y campo'],
  ['gap-2', 'w-2', '8 px', 'Botones contiguos'],
  ['gap-3', 'w-3', '12 px', 'Filtros'],
  ['gap-5', 'w-5', '20 px', 'Campos de un formulario'],
  ['gap-6', 'w-6', '24 px', 'Bloques de una página y relleno de tarjetas'],
  ['p-10', 'w-10', '40 px', 'Margen de página en escritorio'],
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-6">
      <SectionTitle>{title}</SectionTitle>
      {children}
    </section>
  );
}

export default function StyleGuidePage() {
  const user = useSession();
  const [brand, setBrand] = useState('');
  const [hex, setHex] = useState('');
  const valid = isHexColor(hex) && contrastWithWhite(hex) >= 4.5;

  // Preview only: leaving the page restores the configured colour.
  useEffect(() => {
    if (!brand) return;
    const root = document.documentElement.style;
    const configured = root.getPropertyValue('--brand');
    root.setProperty('--brand', brand);
    return () => root.setProperty('--brand', configured);
  }, [brand]);

  return (
    <AppShell user={user}>
      <PageHeader title="Guía de estilos" description="Las piezas con las que se construye cada pantalla." />

      <Section title="Color por ayuntamiento">
        <Text muted>Cada municipio define un solo color en BRAND_COLOR. Debe tener contraste 4,5:1 con el blanco; si no, se usa {DEFAULT_BRAND}.</Text>
        <div className="flex flex-wrap items-end gap-2">
          {BRAND_PRESETS.map((p) => (
            <Button key={p.color} variant="secondary" size="sm" aria-pressed={brand === p.color} onClick={() => setBrand(p.color)}>
              <span aria-hidden className="size-3 rounded-full" style={{ background: p.color }} />
              {p.name}
            </Button>
          ))}
          <Field label="Otro color" htmlFor="hex" className="w-36">
            <Input id="hex" placeholder="#005a8c" value={hex} onChange={(e) => setHex(e.target.value.trim())} />
          </Field>
          <Button size="sm" disabled={!valid} onClick={() => setBrand(hex)}>Probar</Button>
        </div>
        {isHexColor(hex) && (
          <Alert tone={valid ? 'success' : 'danger'}>Contraste con blanco: {contrastWithWhite(hex).toFixed(1)}:1</Alert>
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3">
          {COLORS.map(([name, className, use]) => (
            <div key={name} className="flex flex-col gap-1">
              <div className={`h-12 rounded-control border border-line ${className}`} />
              <span className="text-sm font-medium">{name}</span>
              <span className="text-xs text-muted">{use}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Títulos y párrafos">
        <p className="text-3xl font-semibold tracking-tight">Título de página · 30 px</p>
        <SectionTitle>Título de sección · 18 px</SectionTitle>
        <Text className="max-w-prose">Párrafo · 14 px con interlineado amplio. Las líneas no deben pasar de unos 65 caracteres.</Text>
        <Text muted>Texto secundario, para ayudas y metadatos.</Text>
      </Section>

      <Section title="Espaciado">
        {SPACING.map(([token, width, px, use]) => (
          <div key={token} className="flex items-center gap-3 text-sm">
            <span className="w-16 font-mono text-xs">{token}</span>
            <span className="w-12"><span className={`block h-3 rounded-sm bg-primary ${width}`} /></span>
            <span className="w-12 text-muted">{px}</span>
            <span>{use}</span>
          </div>
        ))}
      </Section>

      <Section title="Botones y menús">
        <div className="flex flex-wrap items-center gap-2">
          <Button>Principal</Button>
          <Button variant="secondary">Secundario</Button>
          <Button variant="ghost">Discreto</Button>
          <Button variant="danger">Destructivo</Button>
          <Button disabled>Desactivado</Button>
          <Button size="sm">Pequeño</Button>
          <Menu>
            <MenuTrigger className={buttonVariants({ variant: 'secondary' })}>Menú ▾</MenuTrigger>
            <MenuContent>
              <MenuItem>Ver detalle</MenuItem>
              <MenuItem>Ver en el mapa</MenuItem>
              <MenuItem className="text-danger">Descartar</MenuItem>
            </MenuContent>
          </Menu>
        </div>
      </Section>

      <Section title="Campos">
        <div className="grid max-w-2xl gap-5 sm:grid-cols-2">
          <Field label="Texto" htmlFor="g-text"><Input id="g-text" placeholder="Escribe aquí" /></Field>
          <Field label="Lista" htmlFor="g-select">
            <Select id="g-select"><option>Alumbrado</option><option>Ruido</option></Select>
          </Field>
          <Field label="Texto largo" htmlFor="g-area" className="sm:col-span-2"><Textarea id="g-area" rows={3} /></Field>
        </div>
      </Section>

      <Section title="Alertas y etiquetas">
        <Alert title="Información">Hay datos nuevos disponibles.</Alert>
        <Alert tone="success" title="Correcto">El aviso se ha guardado.</Alert>
        <Alert tone="warning" title="Atención">Tres avisos parecidos en la misma zona.</Alert>
        <Alert tone="danger" title="Error">No se ha podido cargar la fuente.</Alert>
        <div className="flex flex-wrap gap-2">
          <Badge>Recibido</Badge>
          <Badge tone="warning">En revisión</Badge>
          <Badge tone="info">Aceptado</Badge>
          <Badge tone="success">Resuelto</Badge>
          <Badge tone="danger">Urgente</Badge>
        </div>
      </Section>

      <Section title="Cifras clave y tarjetas">
        <Text muted>Cifras de ejemplo, no reales.</Text>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
          <StatCard label="Abiertos" value="42" />
          <StatCard label="Nuevos en 7 días" value="11" />
          <StatCard label="Resueltos este mes" value="9" hint="Ejemplo" />
        </div>
        <Card><Text>Una tarjeta agrupa contenido relacionado. No se anidan.</Text></Card>
      </Section>

      <Section title="Pestañas y tablas">
        <Tabs defaultValue="list">
          <TabsList aria-label="Vista">
            <TabsTrigger value="list">Lista</TabsTrigger>
            <TabsTrigger value="map">Mapa</TabsTrigger>
          </TabsList>
          <TabsContent value="list">
            <Table>
              <TableHead><tr><Th>Problema</Th><Th>Barrio</Th><Th>Estado</Th></tr></TableHead>
              <TableBody>
                <tr><Td>Rampa rota (ejemplo)</Td><Td>Deusto</Td><Td><Badge tone="warning">En revisión</Badge></Td></tr>
                <tr><Td>Farolas apagadas (ejemplo)</Td><Td>Rekalde</Td><Td><Badge tone="info">Aceptado</Badge></Td></tr>
              </TableBody>
            </Table>
          </TabsContent>
          <TabsContent value="map"><Text muted>El mapa llega en la siguiente tanda.</Text></TabsContent>
        </Tabs>
      </Section>
    </AppShell>
  );
}
