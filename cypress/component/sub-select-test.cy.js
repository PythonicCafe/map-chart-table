import { defineAsyncComponent, h } from 'vue'
import { NMessageProvider, NConfigProvider, ptBR, datePtBR } from 'naive-ui'
import { createTestingPinia } from '@pinia/testing'

import { useContentStore } from '@/stores/content'
import { useMessageStore } from '@/stores/message'

// --- MOCK DATA ---
const mockFormData = {
    sicks: [
        { label: 'Dengue', value: 'dengue' },
        { label: 'Gripe', value: 'gripe' },
    ],
    immunizers: [
        { label: 'Pfizer', value: 'pfizer' },
        { label: 'Coronavac', value: 'coronavac' },
    ],
    doses: [
        { label: '1ª Dose', value: 'd1' },
        { label: '2ª Dose', value: 'd2' },
    ],
    years: [
        { label: '2023', value: '2023' },
        { label: '2024', value: '2024' },
    ],
    granularities: [
        { label: 'País', value: 'País' },
        { label: 'Estado', value: 'Estado' },
        { label: 'Municípios', value: 'Municípios' },
    ],
    locals: [
        { label: 'Paraíba', value: 'PB' },
        { label: 'São Paulo', value: 'SP' },
    ],
    cities: [
        { label: 'João Pessoa', value: '2507507', uf: 'PB', codigo6: '250750' },
        {
            label: 'Campina Grande',
            value: '2504009',
            uf: 'PB',
            codigo6: '250400',
        },
    ],
    local: [],
    city: [],
    type: null,
    periodStart: null,
    periodEnd: null,
    granularity: null,
    sickImmunizer: null,
    dose: null,
}

describe('<SubSelect />', () => {
    const mountWithStore = (props = {}, customContentState = {}) => {
        const SubSelectAsync = defineAsyncComponent(
            () => import('@/components/main/card-components/sub-select')
        )
        return cy.mount(NConfigProvider, {
            props: { locale: ptBR, dateLocale: datePtBR },
            slots: {
                default: () =>
                    h(
                        NMessageProvider,
                        {},
                        {
                            default: () => h(SubSelectAsync, { ...props }),
                        }
                    ),
            },
            global: {
                plugins: [
                    createTestingPinia({
                        createSpy: cy.spy,
                        stubActions: true,
                        initialState: {
                            [useContentStore.$id]: {
                                tab: 'chart',
                                tabBy: 'sicks',
                                disableLocalSelect: false,
                                yearSlideAnimation: false,
                                ...customContentState,
                                form: {
                                    ...mockFormData,
                                    ...customContentState.form,
                                },
                            },
                            [useMessageStore.$id]: {},
                        },
                    }),
                ],
            },
        })
    }

    it('deve renderizar todos os campos principais por padrão', () => {
        mountWithStore()

        cy.contains('label', 'Doença').should('be.visible')
        cy.contains('label', 'Dose').should('be.visible')
        cy.contains('label', 'Tipo de dado').should('be.visible')
        cy.contains('label', 'Estados').should('be.visible')
        cy.contains('label', 'Abrangência temporal').should('be.visible')
        cy.contains('label', 'Granularidade').should('be.visible')

        cy.contains('label', 'Municípios').should('not.exist')
    })

    it('deve alternar o label entre "Doença" e "Vacina" baseado no tabBy', () => {
        mountWithStore({}, { tabBy: 'sicks' })
        cy.contains('label', 'Doença').should('be.visible')
        cy.contains('label', 'Vacina').should('not.exist')

        mountWithStore({}, { tabBy: 'immunizers' })
        cy.contains('label', 'Vacina').should('be.visible')
        cy.contains('label', 'Doença').should('not.exist')
    })

    it('deve mostrar o seletor de Municípios apenas quando Granularidade for "Municípios"', () => {
        // Caso 1: Granularidade Estado -> Municípios oculto
        mountWithStore(
            {},
            {
                form: { granularity: 'Estado' },
            }
        )
        cy.wait(150)
        cy.contains('label', 'Municípios').should('not.exist')

        // Caso 2: Granularidade Municípios -> Municípios visível
        mountWithStore(
            {},
            {
                form: { granularity: 'Municípios' },
            }
        )
        cy.wait(150)
        cy.contains('label', 'Municípios').should('be.visible')
    })

    it('deve aplicar classe mobile quando a prop isMobileScreen for true', () => {
        mountWithStore({ isMobileScreen: true })

        cy.get('.mct-selects').should('have.class', 'mct-selects--modal')
    })

    it('deve chamar a action clear() da store ao clicar no botão de borracha', () => {
        mountWithStore()

        cy.get('button[title="Limpar todas as seleções"]').click()

        cy.then(() => {
            const contentStore = useContentStore()
            expect(contentStore.form.sickImmunizer).to.be.null
            expect(contentStore.form.dose).to.be.null
            expect(contentStore.form.type).to.be.null
            expect(contentStore.form.local).to.deep.equal([])
            expect(contentStore.form.city).to.deep.equal([])
            expect(contentStore.clear).to.have.been.called
        })
    })

    it('deve desabilitar campos quando yearSlideAnimation for true', () => {
        mountWithStore({}, { yearSlideAnimation: true })

        cy.get('.mct-selects .n-tree-select .n-base-selection').should(
            'have.class',
            'n-base-selection--disabled'
        )
        cy.get('button[title="Limpar todas as seleções"]').should('be.disabled')
    })

    it('deve renderizar as opções corretas dentro do Select', () => {
        mountWithStore({}, { tabBy: 'sicks' })

        cy.get('.mct-selects .n-tree-select').click()

        cy.get('.n-tree-select-menu')
            .should('be.visible')
            .within(() => {
                cy.contains('.n-tree-node-content__text', 'Dengue').should(
                    'be.visible'
                )
                cy.contains('.n-tree-node-content__text', 'Gripe').should(
                    'be.visible'
                )
            })
    })

    for (const tab of ['chart', 'table']) {
        it(`deve permitir múltiplas doenças em ${tab} e aplicar ao fechar o menu`, () => {
            mountWithStore({}, { tab, form: { sickImmunizer: [] } })

            cy.get('.mct-selects .n-tree-select').click()
            for (const label of ['Dengue', 'Gripe']) {
                cy.get('.n-tree-select-menu:visible')
                    .contains('.n-tree-node-content__text', label)
                    .closest('.n-tree-node')
                    .find('.n-checkbox')
                    .click()
            }

            cy.get('.mct-selects .n-tree-select')
                .should('contain', 'Dengue')
                .and('contain', 'Gripe')
            cy.then(() => {
                expect(useContentStore().setFormField).not.to.have.been.called
            })

            cy.get('body').type('{esc}')
            cy.get('.n-tree-select-menu:visible').should('not.exist')
            cy.then(() => {
                expect(useContentStore().setFormField).to.have.been.calledWith(
                    'sickImmunizer',
                    ['dengue', 'gripe']
                )
            })
        })

        it(`deve exibir doenças e doses já selecionadas ao montar em ${tab}`, () => {
            mountWithStore(
                {},
                { tab, form: { sickImmunizer: ['dengue'], dose: ['d1'] } }
            )

            cy.get('.mct-selects .n-tree-select .n-tag__content').should(
                'contain',
                'Dengue'
            )
            cy.get('[data-test="select-dose"] .n-tag__content').should(
                'contain',
                '1ª Dose'
            )
        })
    }

    it('deve selecionar uma única doença no mapa e aplicar imediatamente', () => {
        mountWithStore({}, { tab: 'map' })

        cy.get('.mct-selects .n-tree-select').click()
        cy.get('.n-tree-select-menu:visible').within(() => {
            cy.get('.n-checkbox').should('not.exist')
            cy.contains('.n-tree-node-content__text', 'Dengue').click()
        })

        cy.get('.n-tree-select-menu:visible').should('not.exist')
        cy.get('.mct-selects .n-tree-select').should('contain', 'Dengue')
        cy.then(() => {
            expect(useContentStore().setFormField).to.have.been.calledWith(
                'sickImmunizer',
                'dengue'
            )
        })
    })

    it('deve alternar dose múltipla ou simples conforme a quantidade de doenças', () => {
        mountWithStore(
            {},
            { form: { sickImmunizer: ['dengue'], dose: ['d1'] } }
        )

        cy.get('[data-test="select-dose"] .n-base-selection').should(
            'have.class',
            'n-base-selection--multiple'
        )
        cy.then(() => {
            useContentStore().form.sickImmunizer = ['dengue', 'gripe']
            useContentStore().form.dose = 'd1'
        })
        cy.get('[data-test="select-dose"] .n-base-selection')
            .should('not.have.class', 'n-base-selection--multiple')
            .find('.n-base-selection-label')
            .should('contain', '1ª Dose')
    })

    it('deve exibir selects de ano de inicio e fim', () => {
        mountWithStore()

        cy.get('.start-datepicker').should('exist')
        cy.get('.end-datepicker').should('exist')
    })
})
