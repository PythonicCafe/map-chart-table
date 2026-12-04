import { h } from 'vue'
import { createTestingPinia } from '@pinia/testing'
import Map from '@/components/main/card-components/map/map'
import { useContentStore, useMapStore } from '@/stores'

describe('<Map /> - carregamentos pendentes', () => {
    let contentStore
    let mapStore
    let resolveMap

    beforeEach(() => {
        const pinia = createTestingPinia({
            createSpy: cy.spy,
            stubActions: true,
            initialState: { content: { tab: 'map' } },
        })
        contentStore = useContentStore(pinia)
        mapStore = useMapStore(pinia)
        const pendingMap = new Promise((resolve) => {
            resolveMap = resolve
        })
        mapStore.updateMap = cy.stub().callsFake(() => {
            mapStore.loadingMap = true
            return pendingMap
        })
        mapStore.setMapData.as('setMapData')

        cy.mount(
            {
                render: () =>
                    contentStore.tab === 'map'
                        ? h(Map)
                        : h(
                              'div',
                              { 'data-test': 'active-tab' },
                              contentStore.tab
                          ),
            },
            { global: { plugins: [pinia] } }
        )
    })

    for (const tab of ['table', 'chart']) {
        it(`não solicita dados do mapa após mudar para ${tab}`, () => {
            cy.then(() => {
                expect(mapStore.updateMap).to.have.been.calledOnce
                contentStore.tab = tab
            })
            cy.get('[data-test="active-tab"]').should('have.text', tab)
            cy.then(async () => {
                resolveMap()
                await mapStore.updateMap.firstCall.returnValue
            })
            cy.get('@setMapData').should('not.have.been.called')
            cy.then(() => {
                expect(mapStore.loadingMap).to.equal(false)
            })
        })
    }

    it('somente a atualização mais recente solicita os dados do mapa', () => {
        cy.then(() => {
            mapStore.updateMap.onSecondCall().resolves()
            contentStore.form.dose = '1ª dose'
        })
        cy.get('@setMapData').should('have.been.calledOnce')
        cy.then(async () => {
            resolveMap()
            await mapStore.updateMap.firstCall.returnValue
        })
        cy.get('@setMapData').should('have.been.calledOnce')
    })
})
