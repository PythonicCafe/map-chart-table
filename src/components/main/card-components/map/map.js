import { defineComponent, onBeforeUnmount, onMounted, watch } from 'vue'

import { NSpin } from 'naive-ui'

import { useMapStore, useContentStore } from '@/stores/index'
import { storeToRefs } from 'pinia'

export default defineComponent({
    components: { NSpin },
    setup() {
        const mapStore = useMapStore()
        const { mapElement } = storeToRefs(mapStore)
        const contentStore = useContentStore()
        const { form } = storeToRefs(contentStore)

        let updateId = 0
        const updateSetMap = async () => {
            const currentUpdateId = ++updateId
            await mapStore.updateMap()
            if (currentUpdateId !== updateId) {
                return
            }
            await mapStore.setMapData()
        }

        onBeforeUnmount(() => {
            updateId++
            mapStore.loadingMap = false
        })

        onMounted(async () => {
            await updateSetMap()
        })
        watch(
            () => {
                return [
                    form.value.sickImmunizer,
                    form.value.dose,
                    form.value.type,
                    form.value.local,
                    form.value.granularity,
                    form.value.periodStart,
                    form.value.periodEnd,
                ]
            },
            async () => {
                await updateSetMap()
            }
        )

        watch(
            () => form.value.period,
            async (period) => {
                mapStore.updatePeriodManual(period)
            }
        )

        return { mapElement }
    },
    template: `
    <section>
      <div class="map-container" style="position: relative;">
        <div ref="mapElement" id="map"></div>
      </div>
    </section>
  `,
})
