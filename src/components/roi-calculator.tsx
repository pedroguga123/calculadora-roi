import { useState, useCallback, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ShoppingCart,
  DollarSign,
  Percent,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Target,
  Minus,
} from "lucide-react";

type Mode = "cpl" | "cac";

interface FormData {
  investimento: number;
  ticketMedio: number;
  taxaConversao: number;
  custoLead: number;
  numeroLeads: number;
  margemBruta: number;
}

const DEFAULT_VALUES: FormData = {
  investimento: 5000,
  ticketMedio: 150,
  taxaConversao: 3,
  custoLead: 10,
  numeroLeads: 500,
  margemBruta: 40,
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const formatBRL = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const formatPercent = (value: number) =>
  `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;

const formatMultiplier = (value: number) => `${value.toFixed(2)}x`;

const formatInteger = (value: number) =>
  new Intl.NumberFormat("pt-BR").format(value);

export function RoiCalculator() {
  const [mode, setMode] = useState<Mode>("cpl");
  const [form, setForm] = useState<FormData>(DEFAULT_VALUES);

  const updateField = useCallback(
    (field: keyof FormData, rawValue: string) => {
      const value = rawValue === "" ? 0 : parseFloat(rawValue);
      if (isNaN(value)) return;

      setForm((prev) => {
        const next = { ...prev };

        switch (field) {
          case "investimento": {
            const clamped = clamp(value, 0, 15_000_000);
            next.investimento = clamped;
            if (next.custoLead > 0) {
              next.numeroLeads = Math.floor(clamped / next.custoLead);
            }
            break;
          }
          case "custoLead": {
            const clamped = clamp(value, 0, 15_000_000);
            next.custoLead = clamped;
            if (clamped > 0) {
              next.numeroLeads = Math.floor(next.investimento / clamped);
            }
            break;
          }
          case "numeroLeads": {
            const clamped = clamp(value, 0, 15_000_000);
            next.numeroLeads = clamped;
            if (clamped > 0) {
              next.custoLead = parseFloat(
                (next.investimento / clamped).toFixed(2)
              );
            }
            break;
          }
          case "taxaConversao":
            next.taxaConversao = clamp(value, 0, 100);
            break;
          case "margemBruta":
            next.margemBruta = clamp(value, 0, 100);
            break;
          case "ticketMedio":
            next.ticketMedio = clamp(value, 0, 15_000_000);
            break;
        }

        return next;
      });
    },
    []
  );

  const results = useMemo(() => {
    const vendas =
      mode === "cpl"
        ? Math.floor(form.numeroLeads * (form.taxaConversao / 100))
        : form.numeroLeads;

    const faturamento = vendas * form.ticketMedio;
    const margemBrutaValor = faturamento * (form.margemBruta / 100);
    const lucroOperacional = margemBrutaValor - form.investimento;
    const roas = form.investimento > 0 ? faturamento / form.investimento : 0;
    const roi =
      form.investimento > 0
        ? (lucroOperacional / form.investimento) * 100
        : 0;

    return { vendas, faturamento, margemBrutaValor, lucroOperacional, roas, roi };
  }, [form, mode]);

  const status = useMemo(() => {
    if (results.lucroOperacional > 0)
      return {
        type: "profit" as const,
        text: "Campanha Lucrativa",
        icon: TrendingUp,
      };
    if (results.lucroOperacional === 0)
      return {
        type: "even" as const,
        text: "Campanha Empatada",
        icon: Minus,
      };
    return {
      type: "loss" as const,
      text: "Campanha com Prejuizo",
      icon: TrendingDown,
    };
  }, [results.lucroOperacional]);

  const inputFields = useMemo(() => {
    const isCPL = mode === "cpl";
    return [
      {
        id: "investimento" as const,
        label: "Investimento em Anuncios (R$)",
        min: 0,
        max: 15_000_000,
      },
      {
        id: "ticketMedio" as const,
        label: "Ticket Medio (R$)",
        min: 0,
        max: 15_000_000,
      },
      {
        id: "taxaConversao" as const,
        label: "Taxa de Conversao (%)",
        min: 0,
        max: 100,
        visible: isCPL,
      },
      {
        id: "custoLead" as const,
        label: isCPL ? "Custo por Lead (R$)" : "Custo por Aquisicao - CAC (R$)",
        min: 0,
        max: 15_000_000,
      },
      {
        id: "numeroLeads" as const,
        label: isCPL ? "Numero de Leads" : "Numero de Vendas",
        min: 0,
        max: 15_000_000,
      },
      {
        id: "margemBruta" as const,
        label: "Margem Bruta (%)",
        min: 0,
        max: 100,
      },
    ].filter((f) => f.visible !== false);
  }, [mode]);

  const metricCards = [
    {
      label: "Vendas Previstas",
      value: formatInteger(results.vendas),
      icon: ShoppingCart,
      accent: false,
    },
    {
      label: "Faturamento",
      value: formatBRL(results.faturamento),
      icon: DollarSign,
      accent: false,
    },
    {
      label: "Margem Bruta",
      value: formatBRL(results.margemBrutaValor),
      icon: Percent,
      accent: false,
    },
    {
      label: "Lucro Operacional",
      value: formatBRL(results.lucroOperacional),
      icon: TrendingUp,
      accent: false,
      conditional: true,
      positive: results.lucroOperacional >= 0,
    },
    {
      label: "ROAS",
      value: formatMultiplier(results.roas),
      icon: BarChart3,
      accent: false,
    },
    {
      label: "ROI",
      value: formatPercent(results.roi),
      icon: Target,
      accent: false,
      conditional: true,
      positive: results.roi >= 0,
    },
  ];

  const StatusIcon = status.icon;

  return (
    <div className="min-h-screen bg-brand-deep px-4 py-10 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Subtle radial glow — brand signature */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse at 30% 20%, rgba(139,26,26,0.07) 0%, transparent 50%), radial-gradient(ellipse at 70% 80%, rgba(92,61,46,0.05) 0%, transparent 50%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-5xl space-y-10">
        {/* Header */}
        <div className="text-center space-y-4">
          <span className="inline-block text-[10px] font-semibold tracking-[0.35em] uppercase text-brand-red">
            Growth Partner
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-brand-white leading-tight">
            Calculadora de{" "}
            <em className="italic text-brand-red">ROAS</em> &{" "}
            <em className="italic text-brand-red">ROI</em>
          </h1>
          <p className="text-brand-tan font-light text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Analise a performance das suas campanhas de trafego pago e tome
            decisoes baseadas em dados.
          </p>
          {/* Brand divider line */}
          <div
            className="mx-auto mt-2"
            style={{
              width: "120px",
              height: "1px",
              background: "linear-gradient(90deg, transparent, #8B1A1A, transparent)",
            }}
          />
        </div>

        {/* Inputs Card */}
        <Card className="bg-brand-mid/80 border-brand-tan/10 shadow-2xl backdrop-blur-sm">
          <CardContent className="p-6 sm:p-8 space-y-6">
            {/* Mode Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <Label className="text-[10px] font-semibold tracking-[0.3em] uppercase text-brand-tan whitespace-nowrap">
                Modo de calculo
              </Label>
              <Tabs
                value={mode}
                onValueChange={(v) => setMode(v as Mode)}
                className="w-full sm:w-auto"
              >
                <TabsList className="grid w-full grid-cols-2 sm:w-[400px] bg-brand-black/60 border border-brand-tan/10">
                  <TabsTrigger
                    value="cpl"
                    className="text-xs sm:text-sm text-brand-tan data-[state=active]:bg-brand-red data-[state=active]:text-brand-white transition-all"
                  >
                    Custo por Lead (CPL)
                  </TabsTrigger>
                  <TabsTrigger
                    value="cac"
                    className="text-xs sm:text-sm text-brand-tan data-[state=active]:bg-brand-red data-[state=active]:text-brand-white transition-all"
                  >
                    Custo por Aquisicao (CAC)
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {/* Description with brand left-border */}
            <p
              className="text-sm font-light text-brand-tan/80 pl-4"
              style={{
                borderLeft: "2px solid #8B1A1A",
              }}
            >
              {mode === "cpl"
                ? "Para campanhas de captacao. Vendas = Leads x (Taxa de Conversao / 100)"
                : "Para campanhas de vendas diretas. Vendas = numero informado diretamente"}
            </p>

            {/* Input Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {inputFields.map((field) => (
                <div key={field.id} className="space-y-2">
                  <Label
                    htmlFor={field.id}
                    className="text-xs font-medium text-brand-tan tracking-wide"
                  >
                    {field.label}
                  </Label>
                  <Input
                    id={field.id}
                    type="number"
                    min={field.min}
                    max={field.max}
                    step="any"
                    value={form[field.id] || ""}
                    onChange={(e) => updateField(field.id, e.target.value)}
                    className="h-12 text-base tabular-nums bg-brand-black/50 border-brand-tan/15 text-brand-white placeholder:text-brand-tan/30 focus:border-brand-red focus:ring-brand-red/20 transition-colors"
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Results Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {metricCards.map((metric) => {
            const Icon = metric.icon;
            const isNegative = metric.conditional && !metric.positive;

            return (
              <Card
                key={metric.label}
                className="bg-brand-mid/60 border-brand-tan/8 hover:border-brand-tan/20 shadow-lg transition-all duration-300 group"
              >
                <CardContent className="p-5 sm:p-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium tracking-wider uppercase text-brand-tan/70">
                        {metric.label}
                      </p>
                      <p
                        className={`text-xl sm:text-2xl font-serif font-medium tabular-nums ${
                          isNegative
                            ? "text-brand-red-light"
                            : metric.conditional
                              ? "text-brand-white"
                              : "text-brand-white"
                        }`}
                      >
                        {metric.value}
                      </p>
                    </div>
                    <div
                      className={`rounded-lg p-2.5 transition-colors ${
                        isNegative
                          ? "bg-brand-red/15"
                          : "bg-brand-brown/20"
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 ${
                          isNegative
                            ? "text-brand-red-light"
                            : "text-brand-tan/60"
                        }`}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Status Banner */}
        <Card
          className={`overflow-hidden shadow-2xl ${
            status.type === "profit"
              ? "border-brand-tan/15 bg-brand-mid/60"
              : status.type === "even"
                ? "border-brand-tan/20 bg-brand-mid/60"
                : "border-brand-red/25 bg-brand-mid/60"
          }`}
        >
          <CardContent className="p-0">
            <div className="relative">
              {/* Gradient overlay */}
              <div
                className="absolute inset-0 opacity-10"
                style={{
                  background:
                    status.type === "profit"
                      ? "linear-gradient(135deg, #5C3D2E, #C5A882)"
                      : status.type === "even"
                        ? "linear-gradient(135deg, #C5A882, #5C3D2E)"
                        : "linear-gradient(135deg, #8B1A1A, #5C3D2E)",
                }}
              />
              <div className="relative flex flex-col sm:flex-row items-center gap-5 p-7 sm:p-8">
                <div
                  className="rounded-full p-3.5 shadow-xl"
                  style={{
                    background:
                      status.type === "profit"
                        ? "linear-gradient(135deg, #5C3D2E, #C5A882)"
                        : status.type === "even"
                          ? "linear-gradient(135deg, #C5A882, #5C3D2E)"
                          : "linear-gradient(135deg, #8B1A1A, #5C3D2E)",
                  }}
                >
                  <StatusIcon className="h-6 w-6 text-brand-white" />
                </div>
                <div className="text-center sm:text-left space-y-1.5">
                  <h2 className="font-serif text-2xl sm:text-3xl font-normal text-brand-white tracking-tight">
                    {status.type === "profit" && (
                      <>
                        Campanha{" "}
                        <em className="italic text-brand-tan">Lucrativa</em>
                      </>
                    )}
                    {status.type === "even" && (
                      <>
                        Campanha{" "}
                        <em className="italic text-brand-tan">Empatada</em>
                      </>
                    )}
                    {status.type === "loss" && (
                      <>
                        Campanha com{" "}
                        <em className="italic text-brand-red">Prejuizo</em>
                      </>
                    )}
                  </h2>
                  <p className="text-sm font-light text-brand-tan/70">
                    {status.type === "profit" &&
                      `Lucro de ${formatBRL(results.lucroOperacional)} com ROAS de ${formatMultiplier(results.roas)}`}
                    {status.type === "even" &&
                      "O faturamento cobre exatamente o investimento."}
                    {status.type === "loss" &&
                      `Prejuizo de ${formatBRL(Math.abs(results.lucroOperacional))}. Revise sua estrategia.`}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center pb-4">
          <div
            className="mx-auto mb-4"
            style={{
              width: "60px",
              height: "1px",
              background: "linear-gradient(90deg, transparent, rgba(139,26,26,0.4), transparent)",
            }}
          />
          <p className="text-[10px] font-semibold tracking-[0.4em] uppercase text-brand-tan/30">
            Growth Partner
          </p>
        </div>
      </div>
    </div>
  );
}
