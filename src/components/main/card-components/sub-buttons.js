import { NButton, NIcon, NCard, NScrollbar, NTabs, NTabPane } from 'naive-ui'
import { defineComponent, ref, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { Chart } from 'chart.js'
import { useContentStore, useMessageStore } from '@/stores'
import CanvasDownload from '@/canvas-download'

//@ts-ignore
import CsvWriterGen from 'csvwritergen'

import { formatToTable, formatDatePtBr, formatChartLegendLabel } from '@/utils'

import {
    biBook,
    biListUl,
    biDownload,
    biShareFill,
    biFiletypeCsv,
    biGraphUp,
} from '@/icons'

import sbim from '@/assets/images/sbim.png'
import cc from '@/assets/images/cc.png'
import riAlertLine from '@/assets/images/ri-alert-line.svg'

import ModalGeneric from '@/components/main/modal/modal-generic'
import ModalGenericWithTabs from '@/components/main/modal/modal-genetic-with-tabs'

import Abandono from '@/assets/images/abandono.svg'
import Cobertura from '@/assets/images/cobertura.svg'
import HomGeo from '@/assets/images/hom_geo.svg'
import HomVac from '@/assets/images/hom_vac.svg'
import Meta from '@/assets/images/meta.svg'
import logo from '@/assets/images/logo-vacinabr.svg'

export default defineComponent({
    components: {
        NButton,
        NCard,
        NIcon,
        NScrollbar,
        NTabPane,
        NTabs,
        ModalGeneric,
        ModalGenericWithTabs,
    },
    setup() {
        const messageStore = useMessageStore()
        const contentStore = useContentStore()

        const {
            csvAllDataLink,
            csvRowsExceeded,
            maxCsvExportRows,
            selectsEmpty,
            selectsPopulated,
            aboutVaccines,
            lastUpdateDate,
            form,
            tab,
            mainTitle,
            subTitle,
            legend,
        } = storeToRefs(contentStore)

        /** @type import('vue').Ref */
        const svg = ref(null)
        /** @type import('vue').Ref */
        const chartPNG = ref(null)
        /** @type {import('vue').Ref<string | null>} */
        const chartLegendPNG = ref(null)
        const chartLegendHeight = ref(0)
        /** @type import('vue').Ref */
        const chart = ref(null)

        /** @type import('vue').Ref */
        const showModal = ref(false)
        /** @type import('vue').Ref */
        const showModalVac = ref(false)
        /** @type import('vue').Ref */
        const loadingDownload = ref(false)

        /** @param {import('chart.js').Chart} chartInstance */
        const captureChartLegend = (chartInstance) => {
            chartLegendHeight.value = 0
            chartLegendPNG.value = null
            const canvas = document.createElement('canvas')
            canvas.width = 1400
            const ctx = canvas.getContext('2d')
            if (!ctx) return
            ctx.font = '14px Arial'
            const lines = []
            const items = (
                chartInstance.options.plugins?.legend?.labels?.generateLabels?.(
                    chartInstance
                ) ?? []
            ).filter((item) => !item.hidden)

            for (const item of items) {
                let line = ''
                let first = true
                const label = formatChartLegendLabel(
                    item.text,
                    form.value.granularity
                )
                for (const word of label.replace(/,\s*/g, ', ').split(/\s+/)) {
                    const text = line ? `${line} ${word}` : word
                    if (line && ctx.measureText(text).width > 1348) {
                        lines.push({ text: line, color: item.strokeStyle, first })
                        line = word
                        first = false
                    } else {
                        line = text
                    }
                }
                lines.push({ text: line, color: item.strokeStyle, first })
            }

            chartLegendHeight.value = lines.length ? lines.length * 22 + 24 : 0
            chartLegendPNG.value = null
            if (!lines.length) return
            canvas.height = chartLegendHeight.value
            ctx.fillStyle = 'white'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            ctx.font = '14px Arial'
            ctx.textBaseline = 'middle'
            lines.forEach((line, index) => {
                const y = 23 + index * 22
                if (line.first) {
                    ctx.fillStyle = line.color ?? '#000'
                    ctx.fillRect(12, y - 5, 14, 10)
                }
                ctx.fillStyle = '#222'
                ctx.fillText(line.text, 36, y)
            })
            chartLegendPNG.value = canvas.toDataURL('image/png')
        }

        const clickShowModal = () => {
            const map = document.querySelector('#canvas')
            svg.value = map?.innerHTML
            const canvas = /** @type{any} */ (document.getElementById('chart'))
            chartPNG.value = null
            if (canvas && !canvas.classList.contains('element-hidden')) {
                const chartInstance = Chart.getChart(canvas)
                if (chartInstance) {
                    const datalabels = chartInstance.options.plugins?.datalabels
                    const padding = chartInstance.options.layout?.padding
                    if (
                        !datalabels ||
                        !padding ||
                        typeof padding !== 'object' ||
                        !('right' in padding)
                    ) {
                        throw new Error('Configuração de exportação do gráfico inválida.')
                    }
                    const datalabelsDisplay = datalabels.display
                    const rightPadding = padding.right
                    try {
                        padding.right = 0
                        datalabels.display = false
                        chartInstance.update('none')
                        chartPNG.value = canvas.toDataURL('image/png', 1)
                        captureChartLegend(chartInstance)
                    } finally {
                        padding.right = rightPadding
                        datalabels.display = datalabelsDisplay
                        chartInstance.update('none')
                    }
                }
            }
            showModal.value = true
        }

        const aboutVaccinesContent = computed(() => {
            const text = aboutVaccines.value
            if (!text || !text.length) {
                return
            }
            const div = document.createElement('div')
            div.innerHTML = text[0].content.rendered
            const result = [...div.querySelectorAll('table>tbody>tr')].map(
                (tr) => {
                    return {
                        header: tr.querySelectorAll('td')[0].innerHTML,
                        content: tr.querySelectorAll('td')[1].innerHTML,
                    }
                }
            )
            return result
        })

        const clickShowVac = () => {
            showModalVac.value = !showModalVac.value
        }

        const copyCurrentLink = () => {
            navigator.clipboard.writeText(window.location.href)
            messageStore.message('success', 'Link copiado para o seu clipboard')
        }

        const sendMail = () => {
            document.location.href =
                'mailto:vacinabr@iqc.org.br?subject=Erro no VacinaBR&body=Sua Mensagem'
        }

        /**
         * @param {string} name
         * @param {string} extension
         */
        const getDownloadFilename = (name, extension) => {
            const now = new Date()
            const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
                .map((part) => String(part).padStart(2, '0'))
                .join('-')
            const time = [now.getHours(), now.getMinutes(), now.getSeconds()]
                .map((part) => String(part).padStart(2, '0'))
                .join('-')
            return `${name}_${date}_${time}.${extension}`
        }

        const downloadCsv = async () => {
            loadingDownload.value = true
            const periodStart = form.value.periodStart
            const periodEnd = form.value.periodEnd
            let years = []
            if (periodStart && periodEnd) {
                let y = Number(periodStart)
                while (y <= Number(periodEnd)) {
                    years.push(y++)
                }
            }

            const currentResult = /** @type{any} */ (
                await contentStore.requestData({ detail: true, csv: true })
            )

            if (currentResult && currentResult.aborted) {
                return
            }
            if (currentResult && currentResult.error) {
                loadingDownload.value = false
            } else if (!currentResult?.result?.data.length) {
                loadingDownload.value = false
                return
            }

            if (!currentResult) {
                messageStore.message(
                    'error',
                    'Preencha os seletores de filtro para gerar csv'
                )
                loadingDownload.value = false
                return
            }
            const filename = getDownloadFilename('table', 'csv')
            // GA Event
            // @ts-ignore
            if (window.gtag) {
                // @ts-ignore
                window.gtag('event', 'file_download', {
                    file_extension: 'csv',
                    link_text: 'Dados utilizados na interface em CSV',
                    file_name: filename,
                })
            }

            const tableData = formatToTable(
                currentResult.result.data,
                currentResult.localNames,
                currentResult.metadata
            )

            const header = tableData.header.map((x) => Object.values(x)[0])
            const type = form.value.type
            header[header.findIndex((head) => head === 'Valor')] = type
            const rows = tableData.rows.map((x) => Object.values(x))
            if (type === 'Doses aplicadas') {
                const index = header.findIndex(
                    (column) => column === 'Doses(qtd)'
                )
                header.splice(index, 1)
                rows.forEach((row) => row.splice(index, 1))
            }

            // TODO: type === 'Meta atingida' should return meta colums as sim or não

            //  Fix header position in csv result
            if (header.length > 7) {
                header.splice(6, 0, header.splice(7, 1)[0])
            } else {
                header.splice(5, 0, header.splice(6, 1)[0])
            }

            const csvwriter = new CsvWriterGen(header, rows)
            csvwriter.anchorElement(filename.slice(0, -4))
            loadingDownload.value = false
        }

        const goToCCLink = () => {
            window.open('https://creativecommons.org/licenses/by/4.0/')
        }

        const downloadPng = async () => {
            const filename = getDownloadFilename('image', 'png')
            // GA Event
            // @ts-ignore
            if (window.gtag) {
                // @ts-ignore
                window.gtag('event', 'file_download', {
                    file_extension: 'png',
                    link_text: 'Mapa PNG',
                    file_name: filename,
                })
            }

            if (!selectsPopulated.value) {
                messageStore.message(
                    'error',
                    'Preencha os seletores de filtro para gerar mapa'
                )
                return
            }

            const svgElement = /** @type{Element} */ (
                document.querySelector('#canvas>svg')
            )
            const svgContent = new XMLSerializer().serializeToString(svgElement)

            // Convert SVG content to a data URL
            const svgBlob = new Blob([svgContent], { type: 'image/svg+xml' })
            const svgUrl = URL.createObjectURL(svgBlob)

            const images = [
                { image: svgUrl, height: 650, width: 650 },
                { image: logo, height: 53, width: 218, posX: 5, posY: 642 },
            ]

            const type = form.value.type
            let legendSvg

            if (type === 'Abandono') {
                legendSvg = Abandono
            } else if (type === 'Cobertura') {
                legendSvg = Cobertura
            } else if (type === 'Homogeneidade geográfica') {
                legendSvg = HomGeo
            } else if (type === 'Homogeneidade entre vacinas') {
                legendSvg = HomVac
            } else if (type === 'Meta atingida') {
                legendSvg = Meta
            }

            if (legendSvg && tab.value === 'map') {
                images.push({
                    image: legendSvg,
                    width: 293,
                    height: 88,
                    posX: 1080,
                    posY: 622,
                })
            }
            const canvasDownload = new CanvasDownload(images, {
                title: mainTitle.value,
                subTitle: subTitle.value,
                source: legend.value + '.',
            })
            await canvasDownload.download(filename)
        }

        const downloadSvg = () => {
            if (!selectsPopulated.value) {
                messageStore.message(
                    'error',
                    'Preencha os seletores de filtro para gerar mapa'
                )
                return
            }

            // GA Event
            // @ts-ignore
            if (window.gtag) {
                // @ts-ignore
                window.gtag('event', 'file_download', {
                    file_extension: 'svg',
                    link_text: 'Mapa SVG',
                    file_name: 'mapa.svg',
                })
            }

            const svgElement = /** @type{Element} */ (
                document.querySelector('#canvas')
            )
            const svgData = svgElement.innerHTML
            const svgBlob = new Blob([svgData], {
                type: 'image/svg+xml;charset=utf-8',
            })
            const svgUrl = URL.createObjectURL(svgBlob)
            const downloadLink = document.createElement('a')
            downloadLink.href = svgUrl
            downloadLink.download = 'mapa.svg'
            document.body.appendChild(downloadLink)
            downloadLink.click()
            document.body.removeChild(downloadLink)
        }

        const downloadCsvAll = () => {
            // GA Event
            // @ts-ignore
            if (window.gtag) {
                // @ts-ignore
                window.gtag('event', 'file_download', {
                    file_extension: 'zip',
                    link_text: 'Dados completos em CSV',
                    file_name: 'vacinabr.zip',
                    link_url: '/wp-content/uploads/vacinabr/vacinabr.zip',
                })
            }

            // @ts-ignore
            window.open(csvAllDataLink.value, '_blank')
        }

        const downloadChartAsImage = async () => {
            const imageLink = document.createElement('a')
            imageLink.download = getDownloadFilename('image', 'png')
            if (!chartPNG.value) {
                messageStore.message(
                    'error',
                    'Preencha os seletores de filtro para gerar imagem'
                )
                return
            }
            // GA Event
            // @ts-ignore
            if (window.gtag) {
                // @ts-ignore
                window.gtag('event', 'file_download', {
                    file_extension: 'png',
                    link_text: 'Chart PNG',
                    file_name: imageLink.download,
                })
            }

            const canvasDownload = new CanvasDownload(
                [
                    { image: chartPNG.value },
                    { image: logo, height: 53, width: 218, posX: 5 },
                ],
                {
                    title: mainTitle.value,
                    subTitle: subTitle.value,
                    source: legend.value + '.',
                }
            )
            const chartImage = new Image()
            chartImage.src = chartPNG.value
            await chartImage.decode()
            let scale = 1
            while (chartImage.naturalWidth * scale > canvasDownload.canvasWidth) {
                scale -= 0.01
            }
            const chartHeight = chartImage.naturalHeight * scale

            // Match the header's wrapping to keep only a small gap above the chart.
            canvasDownload.ctx = document.createElement('canvas').getContext('2d')
            canvasDownload.ctx.font = 'bold 25px Arial'
            const titleBreaks = canvasDownload.drawTextWithLineBreaks(mainTitle.value ?? '', 10, 30)
            let headerBottom = 30 + titleBreaks * 30
            if (subTitle.value) {
                canvasDownload.ctx.font = '17px Arial'
                const subtitleY = titleBreaks ? (titleBreaks + 1) * 45 : 55
                const subtitleBreaks = canvasDownload.drawTextWithLineBreaks(subTitle.value, 12, subtitleY)
                headerBottom = subtitleY + subtitleBreaks * 30
            }
            const chartY = headerBottom + 20
            const footerY = Math.ceil(chartY + chartHeight + 16)
            canvasDownload.images[0].posY = chartY
            canvasDownload.images[1].posY = footerY
            canvasDownload.canvasHeight = footerY + 58
            canvasDownload.yTextSource = footerY + 52

            await canvasDownload.setCanvas()
            const original = canvasDownload.canvas
            const output = document.createElement('canvas')
            output.width = original.width
            output.height = original.height + chartLegendHeight.value
            const ctx = output.getContext('2d')
            if (!ctx) return
            // Insert the legend above the footer without resizing the original content.
            ctx.drawImage(
                original, 0, 0, original.width, footerY,
                0, 0, original.width, footerY
            )
            if (chartLegendPNG.value) {
                const legendImage = new Image()
                legendImage.src = chartLegendPNG.value
                await legendImage.decode()
                ctx.drawImage(legendImage, 0, footerY)
            }
            ctx.drawImage(
                original, 0, footerY, original.width, original.height - footerY,
                0, footerY + chartLegendHeight.value,
                original.width, original.height - footerY
            )
            imageLink.href = output.toDataURL('image/png')
            imageLink.click()
        }

        return {
            aboutVaccinesContent,
            biBook,
            biDownload,
            biFiletypeCsv,
            biGraphUp,
            biListUl,
            biShareFill,
            cc,
            clickShowModal,
            clickShowVac,
            copyCurrentLink,
            csvRowsExceeded,
            downloadCsv,
            downloadPng,
            formatDatePtBr,
            goToCCLink,
            lastUpdateDate,
            legend,
            loadingDownload,
            maxCsvExportRows,
            riAlertLine,
            sbim,
            selectsEmpty,
            sendMail,
            showModal,
            showModalVac,
            svg,
            tab,
            downloadSvg,
            downloadCsvAll,
            downloadChartAsImage,
            chartPNG,
        }
    },
    template: `
    <section>
      <div class="main-card-footer-container">
        <div class="main-card-footer">
          <span class="main-card-footer__legend">{{ legend }}</span>
          <div class="main-card-footer__buttons">
            <n-button
              v-if="aboutVaccinesContent && aboutVaccinesContent.length"
              quaternary
              type="primary"
              style="font-weight: 500"
              @click="clickShowVac"
            >
              <template #icon><n-icon v-html="biBook" /></template>
              Sobre as vacinas
            </n-button>
            <n-button quaternary type="primary" style="font-weight: 500" @click="clickShowModal">
              <template #icon><n-icon v-html="biDownload" /></template>
              Download
            </n-button>
            <n-button quaternary type="primary" style="font-weight: 500" @click="copyCurrentLink">
              <template #icon><n-icon v-html="biShareFill" /></template>
              Compartilhar
            </n-button>
          </div>
        </div>
        <div class="main-card-footer">
          <div style="display: flex; gap: 12px">
            <div class="main-card-footer__legend">Apoio: </div>
            <img :src="sbim" width="100" >
          </div>
          <div
            style="background-color: #f7f7f7; padding: 6px 12px; border-radius: .23rem; display: flex; align-items: center; gap: 8px"
          >
            <img :src="riAlertLine">
            Achou um erro? Escreva para
            <n-button type="primary" text :onClick="sendMail">vacinabr@iqc.org.br</n-button>
          </div>
        </div>
        <div v-if="lastUpdateDate" class="main-card-footer-dates">
          <div v-if="lastUpdateDate.data" style="display: flex; gap: 12px">
            <div class="main-card-footer__legend">Dados coletados em: </div>
            <span>{{ formatDatePtBr(lastUpdateDate.data) }}</span>
          </div>
          <div v-if="lastUpdateDate.platform" style="display: flex; gap: 12px">
            <div class="main-card-footer__legend">Última atualização da plataforma: </div>
            <span>{{ formatDatePtBr(lastUpdateDate.platform) }}</span>
          </div>
        </div>
      </div>
      <modal-generic-with-tabs
        v-model:show="showModalVac"
        title="Sobre as Vacinas"
        :modalContent="aboutVaccinesContent"
      />
      <modal-generic
        v-model:show="showModal"
        title="Download"
        :mask-closable="!loadingDownload"
      >
        <div style="margin: 0px 0px 12px"> Faça o download de conteúdos</div>
        <div style="display: flex; flex-direction: column; gap: 12px">
          <template v-if="tab === 'map'">
            <div style="padding: 0px 0px 12px;">Mapas</div>
            <n-card embedded :bordered="false">
              <div style="display: flex; align-items: center; justify; justify-content: space-between;">
                <div style="display: flex; gap: 12px">
                  <div v-html="svg" style="max-width: 100px"></div>
                  <div style="font-size: 1rem">
                    <h3>Imagem PNG</h3>
                    <p>Adequado para a maioria dos usos, amplamente compatível</p>
                  </div>
                </div>
                <n-button quaternary type="primary" style="font-weight: 500" @click="downloadPng">
                  <template #icon><n-icon v-html="biDownload" /></template>
                  &nbsp;&nbsp;Baixar
                </n-button>
              </div>
            </n-card>
            <n-card v-if="tab === 'map'" embedded :bordered="false">
              <div style="display: flex; align-items: center; justify; justify-content: space-between;">
                <div style="display: flex; gap: 12px">
                  <div v-html="svg" style="max-width: 100px"></div>
                  <div style="font-size: 1rem">
                    <h3>Imagem SVG</h3>
                    <p>Para impressões de alta qualidade e editável em softwares gráficos</p>
                  </div>
                </div>
                <n-button quaternary type="primary" style="font-weight: 500" @click="downloadSvg">
                  <template #icon><n-icon v-html="biDownload" /></template>
                  &nbsp;&nbsp;Baixar
                </n-button>
              </div>
            </n-card>
          </template>
          <template v-if="tab === 'chart'">
            <div style="padding: 0px 0px 12px;">Gráficos</div>
            <n-card embedded :bordered="false">
              <div style="display: flex; align-items: center; justify; justify-content: space-between;">
                <div style="display: flex; gap: 12px; align-items: center">
                  <img
                    v-if="chartPNG"
                    :src="chartPNG"
                    style="max-width: 100px;
                    background-color: white;
                    box-shadow: rgba(149, 157, 165, 0.2) 0px 8px 24px;"
                  />
                  <div v-else style="padding: 0px 24px">
                    <n-icon v-html="biGraphUp" size="50" />
                  </div>
                  <div style="font-size: 1rem">
                    <h3>Gráfico PNG</h3>
                    <p>Para impressões de alta qualidade e editável em softwares gráficos</p>
                  </div>
                </div>
                <n-button quaternary type="primary" style="font-weight: 500" @click="downloadChartAsImage">
                  <template #icon><n-icon v-html="biDownload" /></template>
                  &nbsp;&nbsp;Baixar
                </n-button>
              </div>
            </n-card>
          </template>
        </div>
        <div style="padding: 14px 0px 12px; gap: 12px">Dados</div>
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <n-card embedded :bordered="false">
            <div style="display: flex; align-items: center; justify; justify-content: space-between;">
              <div style="display: flex; gap: 12px; align-items: center">
                <div style="padding: 0px 24px">
                  <n-icon v-html="biFiletypeCsv" size="50" />
                </div>
                <div>
                  <h3>Dados utilizados na interface em CSV</h3>
                  <p>Os dados que estão sendo utilizados nesta interface</p>
                </div>
              </div>
              <n-button
                quaternary type="primary"
                style="font-weight: 500"
                @click="downloadCsv"
                :disabled="tab === 'table' && csvRowsExceeded && !loadingDownload"
                :title="csvRowsExceeded ? 'Excedido limite máximo de ' + maxCsvExportRows.toLocaleString('pt-BR') + ' linhas para download de dados contidos na interface' : ''"
                :loading="loadingDownload"
              >
                <template #icon><n-icon v-html="biDownload" /></template>
                &nbsp;&nbsp;Baixar
              </n-button>
            </div>
          </n-card>
          <n-card embedded :bordered="false">
            <div style="display: flex; align-items: center; justify; justify-content: space-between;">
              <div style="display: flex; gap: 12px; align-items: center">
                <div style="padding: 0px 24px">
                  <n-icon v-html="biFiletypeCsv" size="50" />
                </div>
                <div>
                  <h3>Dados completos em CSV</h3>
                  <p>Todos os dados por município da plataforma vacinaBR</p>
                </div>
              </div>
              <n-button quaternary type="primary" style="font-weight: 500" @click="downloadCsvAll">
                <template #icon><n-icon v-html="biDownload" /></template>
                &nbsp;&nbsp;Baixar
              </n-button>
            </div>
          </n-card>
        </div>
        <div style="display: flex; justify-content: end; margin-top: 12px">
          <div>Licença:</div>
          <div style="margin: 4px 12px 0px; cursor: pointer" :onClick="goToCCLink" title="Atribuição 4.0 Internacional (CC BY 4.0)">
            <img :src="cc" width="100" >
          </div>
        </div>
      </modal-generic>
    </section>
  `,
})
