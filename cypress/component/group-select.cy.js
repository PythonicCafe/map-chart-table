import { h } from 'vue'
import { NConfigProvider, ptBR } from 'naive-ui'
import GroupSelect from '@/components/main/card-components/group-select'

const options = [
    { label: 'Infecções por HPV - Feminino', value: 'hpv-f' },
    { label: 'Infecções por HPV - Masculino', value: 'hpv-m' },
    { label: 'Caxumba', value: 'caxumba' },
]

describe('<GroupSelect />', () => {
    const mountSelect = (props = {}) => {
        const onUpdateValue = cy.spy().as('updateValue')
        return cy.mount(NConfigProvider, {
            props: { locale: ptBR },
            slots: {
                default: () =>
                    h(GroupSelect, {
                        options,
                        ...props,
                        'onUpdate:value': onUpdateValue,
                    }),
            },
        })
    }

    it('deve selecionar os valores das variantes ao marcar um grupo', () => {
        mountSelect({ multiple: true, value: [] })

        cy.get('.n-tree-select').click()
        cy.get('.n-tree-select-menu:visible')
            .contains('.n-tree-node-content__text', /^Infecções por HPV$/)
            .closest('.n-tree-node')
            .find('.n-checkbox')
            .click()

        cy.get('@updateValue').should('have.been.calledWith', [
            'hpv-f',
            'hpv-m',
        ])
        cy.get('.n-tree-select-menu:visible').should('be.visible')
    })

    it('deve expandir o grupo sem selecioná-lo no modo simples', () => {
        mountSelect()

        cy.get('.n-tree-select').click()
        cy.get('.n-tree-select-menu:visible').within(() => {
            cy.contains('.n-tree-node-content__text', 'Feminino').should(
                'be.visible'
            )
            cy.contains(
                '.n-tree-node-content__text',
                /^Infecções por HPV$/
            ).click()
            cy.contains('.n-tree-node-content__text', 'Feminino').should(
                'not.exist'
            )
            cy.contains(
                '.n-tree-node-content__text',
                /^Infecções por HPV$/
            ).click()
            cy.contains('.n-tree-node-content__text', 'Feminino').should(
                'be.visible'
            )
        })
        cy.get('@updateValue').should('not.have.been.called')

        cy.get('.n-tree-select-menu:visible')
            .contains('.n-tree-node-content__text', 'Feminino')
            .click()
        cy.get('@updateValue').should('have.been.calledWith', 'hpv-f')
        cy.get('.n-tree-select-menu:visible').should('not.exist')
    })

    it('deve buscar pelo nome do grupo sem exigir acentos', () => {
        mountSelect({ multiple: true })

        cy.get('.n-tree-select').click()
        cy.get('.n-tree-select input').type('infeccoes')
        cy.get('.n-tree-select-menu:visible').within(() => {
            cy.contains('.n-tree-node-content__text', 'Feminino').should(
                'be.visible'
            )
            cy.contains('.n-tree-node-content__text', 'Masculino').should(
                'be.visible'
            )
            cy.contains('.n-tree-node-content__text', 'Caxumba').should(
                'not.exist'
            )
        })
    })
})
