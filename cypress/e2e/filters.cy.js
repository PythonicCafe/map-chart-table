describe('Filtros - Teste de filtragens', () => {
    beforeEach(() => {
        cy.visit('/')
        cy.fillAllFilters()
    })

    it('Título e subtítulos após definição de filtragem', function () {
        cy.get('h2.main-title').should(
            'have.text',
            'Cobertura vacinal de 1ª dose para Caxumba por estado, Brasil, 2000'
        )

        cy.get('h3.sub-title').should(
            'have.text',
            'Inclui todas as 1ª doses das vacinas do calendário vacinal da criança com componente Caxumba'
        )
    })

    it('Mudança de tipo de doença', function () {
        cy.get('.mct-selects .n-tree-select .n-base-selection-label')
            .should('be.visible')
            .click()

        cy.get('.n-tree-select-menu:visible')
            .contains('.n-tree-node-content__text', 'Coqueluche')
            .should('be.visible')
            .click()

        cy.get('body').type('{esc}')

        cy.get('h2.main-title').should(
            'have.text',
            'Cobertura vacinal de 1ª dose para Coqueluche por estado, Brasil, 2000'
        )

        cy.get('h3.sub-title').should(
            'have.text',
            'Inclui todas as 1ª doses das vacinas do calendário vacinal da criança com componente Coqueluche'
        )
    })

    it('Limpar filtros', function () {
        cy.get('button[title="Limpar todas as seleções"]').click()
        cy.get('.mct-selects .n-tree-select').should('contain', 'Selecione')
        cy.get('[data-test="select-dose"]').should('contain', 'Selecione')
        cy.get('[data-test="select-type"]').should('contain', 'Selecione')
        cy.get('[data-test="select-states"]').should('contain', 'Selecione')
        cy.get('.start-datepicker')
            .should('be.visible')
            .should('contain', 'Início')
        cy.get('.end-datepicker')
            .should('be.visible')
            .should('contain', 'Final')
        cy.get('[data-test="select-granularity"]').should(
            'contain',
            'Selecione'
        )
    })
})
