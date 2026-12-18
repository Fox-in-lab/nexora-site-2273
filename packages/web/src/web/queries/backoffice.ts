import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { orpc } from '../lib/api';

export function useSettings(){return useQuery(orpc.backoffice.settings.queryOptions({retry:false}));}
export function useQuotes(){return useQuery(orpc.backoffice.listQuotes.queryOptions({retry:false}));}
export function useQuote(id:string){return useQuery(orpc.backoffice.getQuote.queryOptions({input:{id},retry:false,enabled:!!id}));}
export function useSaveQuote(){const qc=useQueryClient();return useMutation(orpc.backoffice.saveQuote.mutationOptions({onSuccess:()=>qc.invalidateQueries()}));}
export function useSaveSettings(){const qc=useQueryClient();return useMutation(orpc.backoffice.updateSettings.mutationOptions({onSuccess:()=>qc.invalidateQueries()}));}
export function useAddEntry(){const qc=useQueryClient();return useMutation(orpc.backoffice.addEntry.mutationOptions({onSuccess:()=>qc.invalidateQueries()}));}
export function useRemoveEntry(){const qc=useQueryClient();return useMutation(orpc.backoffice.removeEntry.mutationOptions({onSuccess:()=>qc.invalidateQueries()}));}
export function useShare(){const qc=useQueryClient();return useMutation(orpc.proposals.createShare.mutationOptions({onSuccess:()=>qc.invalidateQueries()}));}
export function useRevoke(){const qc=useQueryClient();return useMutation(orpc.proposals.revoke.mutationOptions({onSuccess:()=>qc.invalidateQueries()}));}
export function usePublicProposal(token:string){return useQuery(orpc.proposals.getPublic.queryOptions({input:{token},retry:false}));}
export function useCatalogShare(){const qc=useQueryClient();return useMutation(orpc.proposals.createCatalog.mutationOptions({onSuccess:()=>qc.invalidateQueries()}));}
export function useCatalogShares(){return useQuery(orpc.proposals.listCatalogShares.queryOptions({retry:false}));}