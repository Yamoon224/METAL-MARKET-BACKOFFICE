'use client'

import { useState, type ChangeEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { ApiError } from '@/lib/apiClient'
import { importProducts } from './api'
import type { ProductImportReport } from './types'

export interface ProductImportModalProps {
  open: boolean
  onClose: () => void
  /** Called after a real (non dry-run) import so the list can refresh. */
  onImported: () => void
}

const TEMPLATE_HEADERS = [
  'name',
  'category',
  'description',
  'option_name',
  'images',
  'is_active',
  'sku',
  'variant_label',
  'unit',
  'price',
  'compare_at_price',
  'stock_quantity',
]

const TEMPLATE_ROWS = [
  ['Paire Nike', 'Chaussures', 'Baskets de sport', 'Pointure', '', 'oui', 'NIKE-38', '38', 'paire', '45000', '', '5'],
  ['Paire Nike', 'Chaussures', '', '', '', '', 'NIKE-40', '40', 'paire', '45000', '50000', '3'],
]

function downloadTemplate() {
  const csv = [TEMPLATE_HEADERS, ...TEMPLATE_ROWS].map((row) => row.join(';')).join('\n')
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'modele-import-produits.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export function ProductImportModal({ open, onClose, onImported }: ProductImportModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [report, setReport] = useState<ProductImportReport | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function handleClose() {
    setFile(null)
    setReport(null)
    setError(null)
    onClose()
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null)
    setReport(null)
    setError(null)
  }

  async function run(dryRun: boolean) {
    if (!file) return
    setBusy(true)
    setError(null)

    try {
      const result = await importProducts(file, dryRun)
      setReport(result)
      if (!dryRun) onImported()
    } catch (caught) {
      setReport(null)
      setError(caught instanceof ApiError ? caught.body.message : 'Import impossible.')
    } finally {
      setBusy(false)
    }
  }

  const imported = report !== null && !report.dry_run
  const canImport = file !== null && report?.dry_run === true && report.errors.length === 0

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Importer des produits"
      size="lg"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={handleClose}>
            {imported ? 'Fermer' : 'Annuler'}
          </Button>
          {!imported && (
            <>
              <Button type="button" variant="secondary" disabled={!file || busy} onClick={() => run(true)}>
                Vérifier le fichier
              </Button>
              <Button type="button" disabled={!file || busy} onClick={() => run(false)}>
                {canImport ? 'Importer' : 'Importer sans vérifier'}
              </Button>
            </>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4 text-sm">
        <p className="text-brand-700">
          Formats acceptés : <strong>CSV</strong>, <strong>XLSX</strong> ou <strong>SQL</strong> (instructions{' '}
          <code>INSERT INTO products_import (…) VALUES (…)</code> uniquement). Une ligne = une variante ; les colonnes du
          produit sont répétées sur chaque ligne. Un produit déjà existant (même slug) est mis à jour, ses variantes sont
          rapprochées par SKU et celles absentes du fichier sont conservées.
        </p>

        <div>
          <Button type="button" variant="secondary" size="sm" onClick={downloadTemplate}>
            Télécharger le modèle CSV
          </Button>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-medium">Fichier</span>
          <input type="file" accept=".csv,.xlsx,.sql" onChange={handleFile} className="rounded-md border border-border p-2" />
        </label>

        {error && (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        )}

        {report && (
          <div className="flex flex-col gap-2 rounded-md border border-border p-3">
            <p className="font-medium text-brand-900">
              {report.dry_run ? 'Vérification terminée (rien n’a été enregistré)' : 'Import terminé'}
            </p>
            <ul className="list-disc pl-5">
              <li>{report.total_rows} ligne(s) lue(s)</li>
              <li>
                Produits : {report.products_created} créé(s), {report.products_updated} mis à jour
              </li>
              <li>
                Variantes : {report.variants_created} créée(s), {report.variants_updated} mise(s) à jour
              </li>
              <li>{report.errors.length} erreur(s)</li>
            </ul>

            {report.errors.length > 0 && (
              <ul className="max-h-48 overflow-auto rounded bg-surface p-2 text-red-600">
                {report.errors.map((item, index) => (
                  <li key={`${item.line}-${index}`}>
                    Ligne {item.line}
                    {item.product ? ` (${item.product})` : ''} : {item.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}
