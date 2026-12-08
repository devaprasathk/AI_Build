export interface ArchiveMilestone {
  id: string;
  name: string;
  timeframe: string;
  xPct: number; // 0..100 for branching tree layout
  yPct: number; // 0..100
  parents: string[];
  children: string[];
  color: string;
  summary: string;
  evidence: string;
  hypothesis: string;
  unknowns: string;
}

export const EVOLUTION_MILESTONES: ArchiveMilestone[] = [
  {
    id: 'prebiotic',
    name: 'Prebiotic Chemistry',
    timeframe: '~4.2 – 3.9 Billion Years Ago (Approx.)',
    xPct: 10,
    yPct: 50,
    parents: [],
    children: ['fuca'],
    color: '#ff9e5e',
    summary:
      'Organic molecules such as amino acids, nucleotides, and lipids formed and concentrated in early Earth environments like hydrothermal vents or shallow pools.',
    evidence: 'Abiotic synthesis of organic monomers is demonstrated in laboratory experiments and meteorites.',
    hypothesis: 'RNA-world and lipid-vesicle models propose self-replicating polymers became enclosed in proto-membranes.',
    unknowns: 'The exact environmental setting and sequence of reactions that produced the first living systems remain unknown.',
  },
  {
    id: 'fuca',
    name: 'FUCA (First Universal Common Ancestor)',
    timeframe: 'Pre-LUCA (Uncertain Date)',
    xPct: 26,
    yPct: 50,
    parents: ['prebiotic'],
    children: ['luca'],
    color: '#14f1d9',
    summary:
      'A proposed early stage in cellular ancestry where primitive translation machinery and ribonucleoprotein systems began operating.',
    evidence: 'Universal conservation of core ribosomal RNA structures points to a very ancient shared translation system.',
    hypothesis: 'FUCA may have been a population of open, exchanging chemical systems rather than a single bounded cell.',
    unknowns: 'FUCA’s exact physical appearance, membrane chemistry, and timeline are not established.',
  },
  {
    id: 'luca',
    name: 'LUCA (Last Universal Common Ancestor)',
    timeframe: '~4.2 – 3.8 Billion Years Ago (Approx.)',
    xPct: 44,
    yPct: 50,
    parents: ['fuca'],
    children: ['bacteria', 'archaea'],
    color: '#38e8ff',
    summary:
      'An ancient population or lineage from which all currently living cellular life—Bacteria, Archaea, and Eukaryotes—descends.',
    evidence: 'Shared genetic code, ATP synthase, and core metabolic pathways across all three domains of life.',
    hypothesis: 'Reconstructed gene sets suggest LUCA lived anaerobically and may have used hydrogen and CO2.',
    unknowns: 'LUCA was not necessarily the first life form; earlier lineages left no surviving descendants.',
  },
  {
    id: 'bacteria',
    name: 'Bacteria',
    timeframe: '>3.5 Billion Years Ago',
    xPct: 64,
    yPct: 26,
    parents: ['luca'],
    children: ['photosynthetic', 'eukaryotes'],
    color: '#39ff9c',
    summary:
      'One of the two primary prokaryotic domains, diversifying into vast metabolic strategies across almost every habitat on Earth.',
    evidence: 'Microfossils, stromatolites, and comparative genomics confirm ancient bacterial diversification.',
    hypothesis: 'Early bacteria adapted to diverse electron donors and later evolved oxygenic photosynthesis.',
    unknowns: 'Deepest branching order within bacterial phyla continues to be refined.',
  },
  {
    id: 'archaea',
    name: 'Archaea',
    timeframe: '>3.5 Billion Years Ago',
    xPct: 64,
    yPct: 74,
    parents: ['luca'],
    children: ['eukaryotes'],
    color: '#ffb347',
    summary:
      'A distinct prokaryotic domain with unique ether-linked membrane lipids, famous for thriving in extreme environments and oceans alike.',
    evidence: 'Distinct ribosomal RNA, lipid chemistry, and DNA replication proteins separate Archaea from Bacteria.',
    hypothesis: 'Asgard archaea share key cytoskeletal and membrane-remodeling genes with Eukaryotes.',
    unknowns: 'Exact ecological conditions of early archaeal divergence are still investigated.',
  },
  {
    id: 'photosynthetic',
    name: 'Photosynthetic Lineages',
    timeframe: '~2.7 – 2.4 Billion Years Ago (Great Oxidation)',
    xPct: 84,
    yPct: 16,
    parents: ['bacteria'],
    children: [],
    color: '#5cffb0',
    summary:
      'Cyanobacteria evolved oxygenic photosynthesis, transforming Earth’s atmosphere and creating new selective pressures.',
    evidence: 'Banded iron formations and sulfur isotope records mark the rise of atmospheric oxygen.',
    hypothesis: 'Rising oxygen forced anaerobic life into refuges while enabling high-energy aerobic respiration.',
    unknowns: 'Precise timing between oxygenic photosynthesis evolution and atmospheric accumulation.',
  },
  {
    id: 'eukaryotes',
    name: 'Eukaryotic Cells',
    timeframe: '~2.0 – 1.6 Billion Years Ago (Approx.)',
    xPct: 80,
    yPct: 56,
    parents: ['archaea', 'bacteria'],
    children: ['multicellular'],
    color: '#b66dff',
    summary:
      'Complex cells with a nucleus and membrane-bound organelles, arising through symbiosis between an archaeal host and bacterial endosymbionts.',
    evidence: 'Mitochondria and chloroplasts retain their own DNA and double membranes of bacterial origin.',
    hypothesis: 'Symbiogenesis provided the energy budget needed for larger genomes and cellular specialization.',
    unknowns: 'Whether the host cell had a nucleus before or after mitochondrial endosymbiosis.',
  },
  {
    id: 'multicellular',
    name: 'Multicellular Life',
    timeframe: '~1.0 – 0.6 Billion Years Ago',
    xPct: 93,
    yPct: 78,
    parents: ['eukaryotes'],
    children: [],
    color: '#ff66e5',
    summary:
      'Independent evolutionary transitions in which cells cooperated, specialized, and formed integrated organisms—one branch among many, not a final goal.',
    evidence: 'Fossil records and molecular clocks show multicellularity evolved independently in plants, fungi, algae, and animals.',
    hypothesis: 'Cell-adhesion and signaling genes co-opted from unicellular ancestors enabled division of labor.',
    unknowns: 'Environmental triggers for early Ediacaran multicellular diversification.',
  },
];

export class EvolutionArchive {
  private modalEl = document.getElementById('archive-modal')!;
  private treeCanvas = document.getElementById('archive-tree-wrap')!;
  private detailEl = document.getElementById('archive-detail')!;
  private previewCanvas = document.getElementById('archive-preview-canvas') as HTMLCanvasElement;
  private selectedId = 'luca';

  public open(): void {
    this.modalEl.classList.remove('hidden');
    this.renderTree();
    this.selectMilestone(this.selectedId);
  }

  public close(): void {
    this.modalEl.classList.add('hidden');
  }

  private renderTree(): void {
    // Render SVG connections + interactive milestone buttons
    const svgLines = EVOLUTION_MILESTONES.flatMap((m) =>
      m.children.map((cid) => {
        const child = EVOLUTION_MILESTONES.find((c) => c.id === cid);
        if (!child) return '';
        return `<line x1="${m.xPct}%" y1="${m.yPct}%" x2="${child.xPct}%" y2="${child.yPct}%" stroke="rgba(56,232,255,0.35)" stroke-width="2" />`;
      })
    ).join('');

    const nodesHtml = EVOLUTION_MILESTONES.map((m) => {
      const active = m.id === this.selectedId ? 'active' : '';
      return `
        <button
          class="archive-node ${active}"
          data-id="${m.id}"
          style="left: ${m.xPct}%; top: ${m.yPct}%; border-color: ${m.color};"
        >
          <span class="archive-node-dot" style="background:${m.color}; box-shadow:0 0 10px ${m.color};"></span>
          <span class="archive-node-name">${m.name.split(' (')[0]}</span>
        </button>
      `;
    }).join('');

    this.treeCanvas.innerHTML = `
      <svg class="archive-svg" viewBox="0 0 100 100" preserveAspectRatio="none">${svgLines}</svg>
      ${nodesHtml}
    `;

    this.treeCanvas.querySelectorAll<HTMLButtonElement>('.archive-node').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.id!;
        this.selectMilestone(id);
      };
    });
  }

  public selectMilestone(id: string): void {
    const m = EVOLUTION_MILESTONES.find((item) => item.id === id) ?? EVOLUTION_MILESTONES[0];
    this.selectedId = m.id;

    this.treeCanvas.querySelectorAll<HTMLButtonElement>('.archive-node').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.id === m.id);
    });

    const relatedLinks = [...m.parents, ...m.children]
      .map((rid) => EVOLUTION_MILESTONES.find((x) => x.id === rid))
      .filter((x): x is ArchiveMilestone => Boolean(x))
      .map((rel) => `<button class="hud-btn archive-rel-btn" data-id="${rel.id}">${rel.name.split(' (')[0]}</button>`)
      .join('');

    this.detailEl.innerHTML = `
      <div class="archive-time" style="color:${m.color}">${m.timeframe}</div>
      <h3>${m.name}</h3>
      <p class="archive-summary">${m.summary}</p>
      <div class="archive-epistemic">
        <div class="epi-box evidence"><strong>ESTABLISHED EVIDENCE:</strong> ${m.evidence}</div>
        <div class="epi-box hypothesis"><strong>SCIENTIFIC HYPOTHESIS:</strong> ${m.hypothesis}</div>
        <div class="epi-box unknown"><strong>UNKNOWN / DEBATED:</strong> ${m.unknowns}</div>
      </div>
      <div class="archive-links">
        <span>Connected Lineages:</span>
        <div class="archive-link-btns">${relatedLinks || '<span>Root Stage</span>'}</div>
      </div>
    `;

    this.detailEl.querySelectorAll<HTMLButtonElement>('.archive-rel-btn').forEach((btn) => {
      btn.onclick = () => this.selectMilestone(btn.dataset.id!);
    });

    this.drawIllustration(m);
  }

  private drawIllustration(m: ArchiveMilestone): void {
    const ctx = this.previewCanvas.getContext('2d');
    if (!ctx) return;
    const w = this.previewCanvas.width;
    const h = this.previewCanvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#040b1a';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 55);
    g.addColorStop(0, m.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 55, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = m.color;
    ctx.lineWidth = 2.5;
    if (m.id === 'prebiotic') {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 26, cy + Math.sin(a) * 22, 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (m.id === 'multicellular') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(cx + 4, cy, m.id === 'eukaryotes' ? 10 : 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
