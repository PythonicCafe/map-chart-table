describe('Múltiplas doses - Teste de filtro de doses', () => {
    beforeEach(() => {
        cy.visit('/')
        cy.fillAllFilters()
    })

    for (const tab of ['Gráfico', 'Tabela']) {
        it(`Mudança entre ${tab} e mapa preserva doença e dose nos seletores`, () => {
            cy.get('.n-tabs-tab').contains(tab).click()
            cy.get(
                tab === 'Gráfico'
                    ? '#chart'
                    : '.n-data-table-tbody .n-data-table-tr'
            ).should('be.visible')
            cy.get('.mct-selects .n-tree-select .n-tag__content').should(
                'contain',
                'Caxumba'
            )
            cy.get('[data-test="select-dose"] .n-tag__content').should(
                'contain',
                '1ª dose'
            )

            cy.get('.n-tabs-tab').contains('Mapa').click()
            cy.get('.mct-selects .n-tree-select .n-base-selection')
                .should('not.have.class', 'n-base-selection--multiple')
                .find('.n-base-selection-label')
                .should('contain', 'Caxumba')
            cy.get('[data-test="select-dose"] .n-base-selection')
                .should('not.have.class', 'n-base-selection--multiple')
                .find('.n-base-selection-label')
                .should('contain', '1ª dose')
        })
    }

    it('Mudança exibição mapa/tabela/gráfico atualiza limite de seletor de municípios', function () {
        cy.get('.n-tabs-tab').contains('Tabela').click()

        cy.get('[data-test="select-granularity"]').should('be.visible').click()
        cy.get('.n-base-select-menu:visible')
            .contains('Municípios')
            .should('be.visible')
            .click()

        cy.get('body').type('{esc}')

        cy.get('.n-base-select-menu').should('not.be.visible')

        cy.get('[data-test="select-city"]').should('be.visible').click()

        cy.get('button.n-button--small-type')
            .should('be.visible')
            .contains('Marcar todos')
            .click()

        cy.get('button.n-button--small-type .n-spin').should('not.be.visible')

        cy.get('body').type('{esc}')

        cy.get('[data-test="select-city"]').should('be.visible').click()

        cy.get('body').type('{esc}')

        cy.get('button.n-button--small-type')
            .contains('Desmarcar todos')
            .should('not.be.visible')

        cy.get('.n-tabs-tab').contains('Gráfico').click()

        cy.get('.n-base-selection-tag-wrapper .n-tag__content').contains('+30')

        cy.get('[data-test="select-city"]').should('be.visible').click()

        // Verifica que tem opção desabilitada no seletor de municípios
        cy.get('.n-base-select-menu:visible')
            .should('be.visible')
            .within(() => {
                cy.get('.n-scrollbar .n-virtual-list').scrollTo('bottom')

                cy.get(
                    'div.n-base-select-option.n-base-select-option--disabled'
                ).should('be.visible')
            })

        cy.get('body').type('{esc}')

        cy.get('.n-base-select-menu').should('not.be.visible')

        cy.get('.n-tabs-tab').contains('Tabela').click()

        cy.get('[data-test="select-city"]').should('be.visible').click()

        // Verifica que não tem opção desabilitada no seletor de municípios
        cy.get('.n-base-select-menu:visible')
            .should('be.visible')
            .within(() => {
                cy.get('.n-scrollbar .n-virtual-list').scrollTo('bottom')

                cy.get(
                    'div.n-base-select-option.n-base-select-option--disabled'
                ).should('not.exist')
            })

        cy.get('body').type('{esc}')

        cy.get('[data-test="select-city"]').should('be.visible').click()

        cy.get('body').type('{esc}')

        cy.get('.n-base-select-menu').should('not.be.visible')
    })
})
