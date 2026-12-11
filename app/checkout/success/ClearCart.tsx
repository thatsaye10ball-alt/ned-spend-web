"use client";
import { useEffect } from "react";
import { writeCart } from "../../../lib/cart";
export default function ClearCart() {
  useEffect(() => { writeCart({}); }, []);
  return null;
}
