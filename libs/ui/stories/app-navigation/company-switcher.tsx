import { useState } from "react"

import { Breadcrumb } from "../../src/molecules/breadcrumb"

export type SwitcherState = "ready" | "pending" | "error" | "unavailable"

const tenants = [
  { label: "Northstar Group", value: "group" },
  { label: "Northstar Labs", value: "labs" },
  { label: "Northstar Retail", value: "retail" },
  { label: "Helios Energy Holding", value: "helios" },
  { label: "Vltava Manufacturing", value: "vltava" },
  { label: "Sandbox (training)", value: "sandbox" },
]

const companies = [
  { label: "Northstar Commerce s.r.o.", value: "commerce", keywords: ["27604977"] },
  { label: "Northstar Distribution GmbH", value: "distribution" },
  { label: "Northstar Logistics s.r.o.", value: "logistics" },
  { label: "Northstar Components a.s.", value: "components" },
  { label: "Northstar Services Sp. z o.o.", value: "services" },
  { label: "Northstar Trading Kft.", value: "trading" },
  { label: "Northstar Austria GmbH", value: "austria" },
  { label: "Northstar Property a.s.", value: "property" },
  { label: "Northstar Energy s.r.o.", value: "energy" },
  { label: "Northstar Foods s.r.o.", value: "foods" },
  { label: "Northstar Digital s.r.o.", value: "digital" },
  { label: "Northstar Ventures SE", value: "ventures" },
]

const companyStatus = {
  ready: {},
  pending: { status: "pending", statusText: "Switching company…" },
  error: { status: "error", statusText: "The company could not be switched. Try again." },
  unavailable: { status: "unavailable", statusText: "Companies could not be loaded." },
} as const

/** Holds the choice an app would keep on the server. */
export function CompanySwitcher({
  collapsed,
  onCompanyChange,
  onTenantChange,
  state = "ready",
}: {
  collapsed?: boolean
  onCompanyChange?: (value: string | null) => void
  onTenantChange?: (value: string) => void
  state?: SwitcherState
}) {
  const [tenant, setTenant] = useState("group")
  const [company, setCompany] = useState<string | null>("commerce")
  const changeCompany = (value: string | null) => {
    setCompany(value)
    onCompanyChange?.(value)
  }
  const tenantName = tenants.find((item) => item.value === tenant)?.label

  return (
    <Breadcrumb.Switcher
      child={{
        label: `Companies in ${tenantName}`,
        none: { label: "No company selected", onSelect: () => changeCompany(null) },
        noMatchText: (query) => `No company matches “${query}”.`,
        onValueChange: changeCompany,
        options: companies,
        searchPlaceholder: "Find a company…",
        value: company,
        ...companyStatus[state],
      }}
      collapsed={collapsed}
      label="Tenant and company"
      parent={{
        label: "Tenants",
        onValueChange: (value) => {
          setTenant(value)
          // A company belongs to its tenant, so the new tenant starts without one.
          setCompany(null)
          onTenantChange?.(value)
        },
        options: tenants,
        value: tenant,
      }}
    />
  )
}
