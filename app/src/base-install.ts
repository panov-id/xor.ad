// First import of main.tsx: the history writes carry the base before any module writes one (App.tsx does at load).
import { installBase } from "./base.ts";

installBase(history);
