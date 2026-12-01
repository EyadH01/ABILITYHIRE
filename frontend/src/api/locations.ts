import { useQuery } from "@tanstack/react-query";
import { request } from "./client";

interface City {
  value: string;
  name_en: string;
  name_ar: string;
}

export interface Governorate {
  value: string;
  name_en: string;
  name_ar: string;
  cities: City[];
}

async function getLocations() {
  return (await request<{ governorates: Governorate[] }>("/api/locations")).governorates;
}

export function useLocations() {
  return useQuery({ queryKey: ["locations"], queryFn: getLocations, staleTime: Infinity });
}
