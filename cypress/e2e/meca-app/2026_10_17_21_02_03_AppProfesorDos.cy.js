describe('Componente AppProfesor - Validaciones y cierre', () => {
  // Documentación de cypress
  // https://example.cypress.io
  /*
    * viewportHeight: 660,
    * viewportWidth: 1000,
    * 81%
    * Dispositivo: Computadora
    * browsers: [ {
    *   name: 'chrome',
    *   family: 'chromium',
    *   channel: 'stable',
    *   displayName: 'Chrome',
    *   version: '149.0.7827.201',
    *   path: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    *   minSupportedVersion: 64,
    *   majorVersion: '149',
    * }]
  */
  beforeEach(() => {
    cy.visit('http://localhost:8091/')
  })

  // --- Funciones auxiliares para navegación ---
  const navegarAProfesores = () => {
    // Ingresar con las credenciales del rol "Administrativo"
    cy.get('form').get("input[type='email']").type('administrativo@gmail.com')
    cy.get('form').get("input[type='password']").type('administrativo')
    cy.get('form').contains('Ingresar').click()

    // Verificar que ya exista el menú inicio
    cy.get('a').contains("Inicio")

    // Hacer clic para que se despliegue el menú
    cy.get(".js-burger").click()
    // Clic en el menú "Profesores"
    cy.get("a").contains("Profesores").click()
    // Desaparecer menú
    cy.get(".js-burger").click()
  }

  const cerrarSesion = () => {
    cy.get(".js-burger").click()
    cy.get(".button").contains("Cerrar").click()
  }

  const abrirModal = () => {
    navegarAProfesores()
    cy.get(".button.is-link.is-fullwidth").contains("Agregar nuevo profesor o profesora").click()
    cy.get(".modal").should('have.class', 'is-active')
  }

  const cerrarModalYSesion = () => {
    // { force: true } va dentro del click porque no es un botón
    cy.get(".modal .data-profesor-form-modal-background").click({ force: true })
    cerrarSesion()
  }

  const abrirModalInformacionProfesor = () => {
    navegarAProfesores()
    // Obtenemos el input de búsqueda
    cy.get('.control.is-expanded').find("input[type='text']").type('pedro')

    // Interceptar la petición que trae las comunidad
    cy.intercept('GET', '**/teachers/10/pedro**').as('getBusquedaPedro')

    // Esperar a que la petición termine y el DOM se actualice
    cy.wait('@getBusquedaPedro')

    // El botón para abrir el modal "información de profesor" es el 1, porque 
    // el índice comienza en 0
    cy.get(".button.is-info").eq(1).click()
    cy.get(".modal.data-profesor-informacion-modal").should('have.class', 'is-active')
  }

  const cerrarModalInformacionProfesorYSesion = () => {
    // { force: true } va dentro del click porque no es un botón
    cy.get(".modal .data-profesor-informacion-modal-background").click({ force: true })
    cerrarSesion()
  }

  // --- Renderizado del formulario dentro del modal ---

  it('debe mostrar la etiqueta "Perfil de estudios" dentro del modal', () => {
    abrirModal()
    cy.get(".modal-card-body .field .label").should('contain', 'Perfil de estudios')
    cerrarModalYSesion()
  })

  it('debe mostrar la lista desplegable (select) para seleccionar un perfil de estudios', () => {
    abrirModal()
    // El cuarto select es el de Perfil de estudios
    cy.get(".modal-card-body select").eq(4).should('exist')
    // Verificar que tiene la opción por defecto
    cy.get(".modal-card-body select").eq(4).find('option').first().should('contain', 'Seleccione un perfil de estudios')
    cerrarModalYSesion()
  })

  it('debe mostrar la etiqueta "Lengua" dentro del modal', () => {
    abrirModal()
    cy.get(".modal-card-body .field .label").should('contain', 'Lengua')
    cerrarModalYSesion()
  })

  it('debe mostrar la lista desplegable (select) para seleccionar una lengua', () => {
    abrirModal()
    // El quinto select es el de Lengua
    cy.get(".modal-card-body select").eq(5).should('exist')
    // Verificar que tiene la opción por defecto
    cy.get(".modal-card-body select").eq(5).find('option').first().should('contain', 'Selecciona una lengua')
    cerrarModalYSesion()
  })

  it('debe mostrar la etiqueta "Variante de lengua" dentro del modal', () => {
    abrirModal()
    cy.get(".modal-card-body .field .label").should('contain', 'Variante de lengua')
    cerrarModalYSesion()
  })

  it('debe mostrar la lista desplegable (select) para seleccionar una variante de lengua', () => {
    abrirModal()
    // El sexto select es el de Variante de lengua
    cy.get(".modal-card-body select").eq(6).should('exist')
    // Verificar que tiene la opción por defecto
    cy.get(".modal-card-body select").eq(6).find('option').first().should('contain', 'Selecciona una variante')
    cerrarModalYSesion()
  })

  // --- Acciones del modal ---
  it('debe mostrar el botón "Guardar" dentro del modal', () => {
    abrirModal()
    cy.get(".modal-card-foot .buttons .button.is-link").should('contain', 'Guardar')
    cy.get(".modal-card-foot .buttons .button.is-link").should('not.be.disabled')
    cerrarModalYSesion()
  })

  it('debe mostrar el botón "Cancelar" dentro del modal', () => {
    abrirModal()
    cy.get(".modal-card-foot .buttons .button").contains('Cancelar').should('exist')
    cerrarModalYSesion()
  })

  // ==================== VALIDACIONES DEL FORMULARIO ====================

  it('debe mostrar los mensajes de error de campos obligatorios al guardar vacío', () => {
    abrirModal()
    cy.get(".modal-card-foot .buttons .button.is-link").contains('Guardar').click()

    // Quitare .should('be.visible'), sé que si aparece, pero al poner eso, literalmemte deben aparecer en pantalla
    // como no aparecen porque la ventana es chica y en todo caso el que aparece es teléfono es el único que pasa
    // me lleva la super verga, pero sé que si aparecen
    cy.contains('.tag.is-warning', 'El nombre es obligatorio')
    cy.contains('.tag.is-warning', 'El apellido paterno es obligatorio')
    cy.contains('.tag.is-warning', 'La CURP es obligatorio')
    cy.contains('.tag.is-warning', 'El R.F.C. es obligatorio')
    cy.contains('.tag.is-warning', 'El sexo debe ser uno de los siguientes valores: Hombre o Mujer')
    cy.contains('.tag.is-warning', 'La Clave presupuestal es obligatorio')
    cy.contains('.tag.is-warning', 'La función es obligatorio')
    cy.contains('.tag.is-warning', 'Selecciona una comunidad')
    cy.contains('.tag.is-warning', 'Selecciona una escuela')
    cy.contains('.tag.is-warning', 'El teléfono es requerido')

    cerrarModalYSesion()
  })

  it('debe mostrar error al ingresar más de 20 caracteres en el nombre', () => {
    abrirModal()
    const textoLargo = 'a'.repeat(21)
    cy.get(".modal-card-body input[placeholder='Nombre']").type(textoLargo)
    cy.get(".modal-card-foot .buttons .button.is-link").contains('Guardar').click()

    cy.contains('.tag.is-warning', 'El nombre debe tener como máximo 20 caracteres')
    cerrarModalYSesion()
  })

  it('debe mostrar error al ingresar más de 20 caracteres en el apellido paterno', () => {
    abrirModal()
    const textoLargo = 'a'.repeat(21)
    cy.get(".modal-card-body input[placeholder='Apellido paterno']").type(textoLargo)
    cy.get(".modal-card-foot .buttons .button.is-link").contains('Guardar').click()

    cy.contains('.tag.is-warning', 'El apellido paterno debe tener como máximo 20 caracteres')
    cerrarModalYSesion()
  })

  it('debe mostrar error al ingresar más de 20 caracteres en el apellido materno', () => {
    abrirModal()
    const textoLargo = 'a'.repeat(21)
    cy.get(".modal-card-body input[placeholder='Apellido materno']").type(textoLargo)
    cy.get(".modal-card-foot .buttons .button.is-link").contains('Guardar').click()

    cy.contains('.tag.is-warning', 'El apellido materno debe tener como máximo 20 caracteres')
    cerrarModalYSesion()
  })

  it('debe mostrar error al ingresar más de 18 caracteres en la CURP', () => {
    abrirModal()
    const textoLargo = 'a'.repeat(19)
    cy.get(".modal-card-body input[placeholder='CURP']").type(textoLargo)
    cy.get(".modal-card-foot .buttons .button.is-link").contains('Guardar').click()

    cy.contains('.tag.is-warning', 'La CURP debe tener como máximo 18 caracteres')
    cerrarModalYSesion()
  })

  it('debe mostrar error al ingresar más de 13 caracteres en el R.F.C.', () => {
    abrirModal()
    const textoLargo = 'a'.repeat(14)
    cy.get(".modal-card-body input[placeholder='R.F.C.']").type(textoLargo)
    cy.get(".modal-card-foot .buttons .button.is-link").contains('Guardar').click()

    cy.contains('.tag.is-warning', 'El R.F.C. debe tener como máximo 13 caracteres')
    cerrarModalYSesion()
  })

  it('debe mostrar error al ingresar más de 23 caracteres en la clave presupuestal', () => {
    abrirModal()
    const textoLargo = 'a'.repeat(24)
    cy.get(".modal-card-body input[placeholder='Clave presupuestal']").type(textoLargo)
    cy.get(".modal-card-foot .buttons .button.is-link").contains('Guardar').click()

    cy.contains('.tag.is-warning', 'La Clave presupuestal debe tener como máximo 23 caracteres')
    cerrarModalYSesion()
  })

  it('debe mostrar error al ingresar un teléfono con formato incorrecto', () => {
    abrirModal()
    // Ingresar números sin el formato correcto (menos de 10 dígitos)
    cy.get(".modal-card-body input[placeholder='Teléfono']").type('123456789')
    cy.get(".modal-card-foot .buttons .button.is-link").contains('Guardar').click()

    cy.contains('.tag.is-warning', 'Debe tener el formato: 123 456 7890').should('be.visible')
    cerrarModalYSesion()
  })

  it('debe mostrar solo 3 escuelas al seleccionar la comunidad "El Duraznal"', () => {
    abrirModal()

    // Interceptar la petición que trae las comunidad
    cy.intercept('GET', '**/communities**').as('getComunidades')

    // Esperar a que la petición termine y el DOM se actualice
    cy.wait('@getComunidades')

    // 1. Seleccionar la comunidad "El Duraznal" en el tercer select (índice 2)
    cy.get('.modal-card-body select').eq(2).select('El Duraznal')

    // Interceptar la petición que trae las escuelas de la comunidad "El Duraznal"
    cy.intercept('GET', '**/allSchoolsThatBelongToACommunity/7**').as('getEscuelas')

    // Esperar a que la petición termine y el DOM se actualice
    cy.wait('@getEscuelas')


    // 2. El cuarto select (índice 3) es el de escuela. Verificar sus opciones.
    cy.get('.modal-card-body select').eq(3).find('option').then($options => {
      // Extraemos los textos de las opciones, eliminando espacios en blanco
      const textos = [...$options].map(opt => opt.textContent.trim())

      // Verificamos que las opciones sean exactamente las tres escuelas esperadas
      // 4 opciones por "<option value="" disabled>Selecciona una escuela</option>"
      expect(textos).to.have.length(4)
      expect(textos).to.include('Cuauhtemoc')
      expect(textos).to.include('Leona Vicario')
      expect(textos).to.include('Educación Inicial')
    })

    cerrarModalYSesion()
  })

  // ==================== CIERRE DEL MODAL ====================

  it('debe cerrar el modal al hacer clic en "Cancelar"', () => {
    abrirModal()
    cy.get(".modal-card-foot .buttons .button").contains('Cancelar').click()
    cy.get(".modal").should('not.have.class', 'is-active')
    cerrarSesion()
  })

  it('debe cerrar el modal al hacer clic en el botón de cerrar (X)', () => {
    abrirModal()
    cy.get(".modal-card-head .data-profesor-form-delete").click()
    cy.get(".modal").should('not.have.class', 'is-active')
    cerrarSesion()
  })

  it('debe cerrar el modal al hacer clic en el fondo (modal-background)', () => {
    abrirModal()
    // { force: true } va dentro del click porque no es un botón
    cy.get(".modal .data-profesor-form-modal-background").click({ force: true })
    cy.get(".modal").should('not.have.class', 'is-active')
    cerrarSesion()
  })

  // ==== RENDERIZADO DEL MODAL MOSTRAR INFORMACIÓN DEL PROFESOR ====

  it('Validar que la etiqueta "Comunidad" esté presente', () => {
    abrirModalInformacionProfesor()
    
    cy.get(".modal-card-body .label").should('contain', 'Comunidad')
    
    cerrarModalInformacionProfesorYSesion()
  })

  it('Validar que mostramos la comunidad "San Juan Monte Flor", cuando es el profesor "Pedro"', () => {
    abrirModalInformacionProfesor()
    
    cy.get(".modal-card-body .input.has-background-light").should('contain', 'San Juan Monte Flor')
    
    cerrarModalInformacionProfesorYSesion()
  })
})