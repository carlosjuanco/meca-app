<script lang="ts">
import { defineComponent, reactive, ref, watch, watchEffect, PropType, nextTick, onMounted } from 'vue'
import helpers from '../../helpers'
import InternalNotification from '../InternalNotification.vue'
import { Field, Form, ErrorMessage } from 'vee-validate'
import { object, string, number, mixed, date } from 'yup'
import type { DataModel } from '../types/teacher'
import type { DataModel as DataModelSchool } from '../types/escuela'
import type { DataModel as DataModelComunity } from '../types/comunidad'

export default defineComponent({
  name: 'ProfesorForm',
  components: {
    Form,
    Field,
    ErrorMessage,
    InternalNotification
  },
  props: {
    show: {
      type: Boolean,
      required: true
    },
    data: {
      type: Object as PropType<DataModel>,
      required: true
    }
  },
  emits: ['close'],
  setup(props, { emit }) {
    const { 
      handleRequest,
      handleErrors,
      phoneTransform,
      convertDate,
      convertReverseDate,
      removeDisallowedCharacters
    } = helpers()
    let loading = ref(false)
    // Crear un contador para la key
    const modalKey = ref(0)

    // Crear un contador para hacer un formulario único
    const formId = `profesor-form-${Math.random().toString(36).slice(2, 8)}`

    // Inicializar la variable form, con datos vacios
    const initialValues = reactive({} as DataModel)

    // Inicializar la variable dataInternalNotification con datos vacios
    let dataInternalNotification = ref({})
    // Inicializar la variable para mostrar u ocultar el diálogo notificaciones internas
    let showModalInternalNotification = ref(false)

    // Esquema de validación
    const schema = object({
      id: number(),
      name: string()
        .required('El nombre es obligatorio')
        .max(20, 'El nombre debe tener como máximo 20 caracteres'),
      paternal_surname: string()
        .required('El apellido paterno es obligatorio')
        .max(20, 'El apellido paterno debe tener como máximo 20 caracteres'),
      maternal_surname: string()
        /**
         * Nullable() siempre va después de string() o number(),
         * 
         * Es necesario utilizarlo cuando no es requerido, cuando edita es donde
         * se ve el beneficio, porque el registrar un nuevo registro no.
         */
        .nullable()
        .max(20, 'El apellido materno debe tener como máximo 20 caracteres'),
      curp: string()
        .required('La CURP es obligatorio')
        .max(18, 'La CURP debe tener como máximo 18 caracteres'),
      rfc: string()
        .required('El R.F.C. es obligatorio')
        .max(13, 'El R.F.C. debe tener como máximo 13 caracteres'),
      gender: mixed()
        .oneOf(['Hombre', 'Mujer'] as const,
          'El sexo debe ser uno de los siguientes valores: Hombre o Mujer')
        .defined()
        .required('El sexo es obligatorio'),
      budget_code: string()
        .required('La Clave presupuestal es obligatorio')
        .max(23, 'La Clave presupuestal debe tener como máximo 23 caracteres'),
      funcion: mixed()
        .oneOf(['Docente', 'Administrativo', 'Docente con grupo', 'Director'] as const,
          'La función debe ser uno de los siguientes valores: Docente, Administrativo, Docente con grupo o Director')
        .required('La función es obligatorio'),
      telephone: string()
        .required('El teléfono es requerido')
        .test('format', 'Debe tener el formato: 123 456 7890', (value) => {
          return /^\d{3} \d{3} \d{4}$/.test(value)
        }),
      motivo: number()
        .nullable(),
      date_of_entry_into_the_sep: date()
        .nullable(),
      study_profile: mixed()
        .nullable()
        .oneOf(['Titulado de U.P.N.', 'Pasante de normal superior', 'Pasante de maestría', 'Pasante de U.P.N.'] as const,
          'El perfil de estudio debe ser uno de los siguientes valores: Titulado de U.P.N., Pasante de normal superior, Pasante de maestría o Pasante de U.P.N.'),
      language: mixed()
        .nullable()
        .oneOf(['Mixteca', 'Cañada', 'Costa', 'Istmo', 'Papaloapan', 'Sierra sur', 'Sierra norte', 'Valles centrales'] as const,
          'La lengua debe ser uno de los siguientes valores: Mixteca, Cañada, Costa, Istmo, Papaloapan, Sierra sur, Sierra norte o Valles centrales'),
      language_variant: mixed()
        .nullable()
        .oneOf(['Alta', 'Baja'] as const,
          'La variante de lengua debe ser uno de los siguientes valores: Alta o Baja'),
      school_id: number()
        .required('La escuela es obligatorio')
        // Si no le pongo esta opción de que al menos tenga un caracter no hace
        // que la escuela sea obligatoria
        .min(1, 'Selecciona una escuela'),
      community_id: number()
        .required('La comunidad es obligatoria')
        // Si no le pongo esta opción de que al menos tenga un caracter no hace
        // que la comunidad sea obligatoria
        .min(1, 'Selecciona una comunidad')
    })

    const firstInput = ref<HTMLInputElement | null>(null)

    // Crear la variable schools para almacenar todas las escuelas
    let schools = reactive<DataModelSchool[]>([])

    // Obtener todas las escuelas
    const getAllTheSchools = async (community_id: number) => {
      try {
        const response = await handleRequest('get', `allSchoolsThatBelongToACommunity/${community_id}`)

        /*
          Reiniciar el array manteniendo la reactividad
          Los tres puntos son el operador de propagación (spread operator).
            Su función es "expandir" o "desempaquetar" los elementos de un array
        */
        schools.splice(0, schools.length, ...response)
      } catch (error) {
        console.log(error)
      }
    }

    // Crear la variable communities para almacenar todas las comunidades
    let communities = reactive<DataModelComunity[]>([])

    // Obtener todas las comunidades
    const getAllTheComminities = async () => {
      try {
        const response = await handleRequest('get', `communities`)

        /*
          Reiniciar el array manteniendo la reactividad
          Los tres puntos son el operador de propagación (spread operator).
            Su función es "expandir" o "desempaquetar" los elementos de un array
        */
        communities.splice(0, communities.length, ...response)
      } catch (error) {
        console.log(error)
      }
    }

    // Manejar el input de teléfono en tiempo real
    const handlePhoneInput = (event: { [key: string]: any }, handleChange: any) => {
      const rawValue = event.target.value
      const formatted = phoneTransform(rawValue)
      
       // ACTUALIZACIÓN CLAVE: Actualizar el valor del campo con el formato
      handleChange(formatted)
      
      // También actualizar el valor en vee-validate
      event.target.value = formatted
    }

    // Manejar el input de tipo texto en tiempo real
    const handleTextTypeInput = (event: { [key: string]: any }, handleChange: any) => {
      const rawValue = event.target.value
      const formatted = removeDisallowedCharacters(rawValue)
      
       // ACTUALIZACIÓN CLAVE: Actualizar el valor del campo con el formato
      handleChange(formatted)
      
      // También actualizar el valor en vee-validate
      event.target.value = formatted
    }

    const save = async (values: DataModel) => {
      loading.value = true
      try {
        let route: string = props.data.id ? '/teachers' : '/teachers/store'

        if (values.date_of_entry_into_the_sep) {
          values.date_of_entry_into_the_sep = convertDate(values.date_of_entry_into_the_sep);
        }

        const response = await handleRequest('post', route, values, props.data.id)

        emit('close')

        dataInternalNotification.value = {
          type: 'Exito',
          message: response.message
        }

        showModalInternalNotification.value = true

      } catch (error: any) {

        dataInternalNotification.value = {
          type: 'Error',
          errors: handleErrors(error),
        }

        showModalInternalNotification.value = true
      } finally {
        loading.value = false
      }
    }

    // Observa a props.data, pero como reemplamos lo de adentro, por eso uso watchEffect
    watchEffect(() => {
      if (props.data) {
        // Lo que me ayuda undefined con la libreria vee-validate, es a crear campos totalmente vacios
        // en caso que no exista un valor en la base de datos.
        let date: string | undefined = undefined
        if(props.data.date_of_entry_into_the_sep) {
          date = convertReverseDate(props.data.date_of_entry_into_the_sep)
        }

        let community: number | string = ""
        if(props.data.school){
          community = props.data.school.community_id
          getAllTheSchools(community)
        }
        
        Object.assign(initialValues, {
          ...props.data,
          date_of_entry_into_the_sep: date,
          community_id: community
        })
      }
    })

    /*
      Miro a props.show, si cambia de valor y es verdadero, entonces ponemos el foco
        al primer elemento del formulario
    */
    watch(() => props.show, async (value: boolean) => {
      if (value) {
        // Incrementar la key cada vez que se abre el modal
        modalKey.value++

        await nextTick()
        if(firstInput.value) {
          firstInput.value.focus()
        }
      }
    })

    onMounted(() => {
      getAllTheComminities()
    })

    return {
      initialValues,
      save,
      loading,
      modalKey,
      formId,
      firstInput,
      schema,
      showModalInternalNotification,
      dataInternalNotification,
      schools,
      getAllTheSchools,
      communities,
      handlePhoneInput,
      handleTextTypeInput
    }
  }
})
</script>

<template>
  <!-- Modal card -->
  <div :class="{'modal': true, 'is-active': show}">
    <div class="modal-background data-profesor-form-modal-background" @click="$emit('close')"></div>

    <div class="modal-card modal-card-large">

      <header class="modal-card-head">
        <p class="modal-card-title">
          <span v-if="data.id">Editar profesor</span>
          <span v-else>Nuevo profesor</span>
        </p>
        <button class="delete data-profesor-form-delete" data- @click="$emit('close')"></button>
      </header>

      <!-- Cuerpo del modal -->
      <section class="modal-card-body">

        <Form
          :id="formId"
          :key="data?.id ? `edit-${data.id}` : `new-${modalKey}`" 
          :validation-schema="schema" 
          :initial-values="initialValues"
          @submit="save"
        >
          <div class="columns">
            <div class="column">
      
              <div class="field">
                <label class="label">Nombre</label>
                <Field name="name" v-slot="{ value, handleChange, handleBlur, field }"
                >
                  <input 
                    :value="value"
                    v-bind="field"
                    @input="(e) => handleTextTypeInput(e, handleChange)"
                    @blur="handleBlur"
                    ref="firstInput"
                    type="text"
                    class="input"
                    placeholder="Nombre"
                  />
                </Field>
                <ErrorMessage name="name" class="tag is-warning"/>
              </div>

              <div class="field">
                <label class="label">Apellido paterno</label>
                <Field name="paternal_surname"
                  v-slot="{ value, handleChange, field }"
                >
                  <input 
                    :value="value"
                    v-bind="field"
                    @input="(e) => handleTextTypeInput(e, handleChange)"
                    type="text"
                    class="input"
                    placeholder="Apellido paterno"
                  />
                </Field>
                <ErrorMessage name="paternal_surname" class="tag is-warning"/>
              </div>

              <div class="field">
                <label class="label">Apellido materno</label>
                <Field name="maternal_surname"
                  v-slot="{ value, handleChange, field }"
                >
                  <input 
                    :value="value"
                    v-bind="field"
                    @input="(e) => handleTextTypeInput(e, handleChange)"
                    type="text"
                    class="input"
                    placeholder="Apellido materno"
                  />
                </Field>
                <ErrorMessage name="maternal_surname" class="tag is-warning"/>
              </div>

              <div class="field">
                <label class="label">CURP</label>
                <Field name="curp"
                  type="text"
                  placeholder="CURP"
                  class="input"
                >
                </Field>
                <ErrorMessage name="curp" class="tag is-warning"/>
              </div>

              <div class="field">
                <label class="label">R.F.C.</label>
                <Field name="rfc"
                  type="text"
                  placeholder="R.F.C."
                  class="input"
                >
                </Field>
                <ErrorMessage name="rfc" class="tag is-warning"/>
              </div>

              <div class="field">
                <label class="label">Sexo</label>
                <div class="select is-fullwidth">
                  <Field name="gender" v-slot="{ field }">
                    <select v-bind="field">
                      <option value="" disabled>Seleccione un sexo</option>
                      <option value="Hombre">Hombre</option>
                      <option value="Mujer">Mujer</option>
                    </select>
                  </Field>
                </div>
                <ErrorMessage name="gender" class="tag is-warning"/>
              </div>

            </div>

            <div class="column">

              <div class="field">
                <label class="label">Clave presupuestal</label>
                <Field name="budget_code"
                  type="text"
                  placeholder="Clave presupuestal"
                  class="input"
                >
                </Field>
                <ErrorMessage name="budget_code" class="tag is-warning"/>
              </div>

              <div class="field">
                <label class="label">Función</label>
                <div class="select is-fullwidth">
                  <Field name="funcion" v-slot="{ field }">
                    <select v-bind="field">
                      <option value="" disabled>Selecciona una función</option>
                      <option value="Docente">Docente</option>
                      <option value="Administrativo">Administrativo</option>
                      <option value="Docente con grupo">Docente con grupo</option>
                      <option value="Director">Director</option>
                    </select>
                  </Field>
                </div>
                <ErrorMessage name="funcion" class="tag is-warning"/>
              </div>

              <div class="field">
                <label class="label">Comunidad</label>
                <div class="select is-fullwidth">
                  <Field
                    v-if="communities.length" 
                    name="community_id" v-slot="{ field, handleChange }">
                    <select
                      v-bind="field"
                      @change="(e) => {
                        handleChange(e)
                        getAllTheSchools(Number(e.target.value))
                      }"
                    >
                      <option value="" disabled>Selecciona una comunidad</option>
                      <option 
                        v-for="comunity in communities" 
                        :key="comunity.id" 
                        :value="Number(comunity.id)"
                      >
                      {{ comunity.name }}
                      </option>
                    </select>
                  </Field>
                  <!-- Placeholder mientras carga -->
                  <select v-else disabled>
                    <option>Cargando comunidades…</option>
                  </select>
                </div>
                <ErrorMessage name="community_id" class="tag is-warning"/>
              </div>

              <div class="field">
                <label class="label">Escuela</label>
                <div class="select is-fullwidth">
                  <Field name="school_id" v-slot="{ field, value }">
                    <select v-bind="field">
                      <option value="" disabled>Selecciona una escuela</option>
                      <option 
                        v-for="school in schools" 
                        :key="school.id" 
                        :value="Number(school.id)"
                        :selected="value === Number(school.id)"
                      >
                      {{ school.name }}
                      </option>
                    </select>
                  </Field>
                </div>
                <ErrorMessage name="school_id" class="tag is-warning"/>
              </div>

              <div class="field">
                <label class="label">Teléfono</label>
                <Field 
                  name="telephone"
                  v-slot="{ field, handleChange }" 
                >
                  <input
                    type="text"
                    v-bind="field"
                    @input="(e) => handlePhoneInput(e, handleChange)"
                    placeholder="Teléfono"
                    maxlength="12"
                    class="input"
                  />
                </Field>
                <ErrorMessage name="telephone" class="tag is-warning"/>
              </div>
            </div>

            <div class="column">

              <div class="field">
                <label class="label">Motivo</label>
                <Field 
                  name="motivo"
                  v-slot="{ value, field }"
                >
                  <input
                    :value="value"
                    v-bind="field"
                    type="number"
                    placeholder="Motivo"
                    max="99"
                    min="0"
                    class="input"
                  />
                </Field>
                <ErrorMessage name="motivo" class="tag is-warning"/>
              </div>

              <div class="field">
                <label class="label">Fecha de ingreso a la SEP</label>
                <Field 
                  name="date_of_entry_into_the_sep"
                  v-slot="{ field }"
                >
                  <input
                    type="date"
                    v-bind="field"
                    placeholder="Fecha de ingreso a la SEP"
                    class="input"
                  />
                </Field>
                <ErrorMessage name="date_of_entry_into_the_sep" class="tag is-warning"/>
              </div>

              <div class="field">
                <label class="label">Perfil de estudios</label>
                <div class="select is-fullwidth">
                  <Field name="study_profile" v-slot="{ field }">
                    <select v-bind="field">
                      <option value="" disabled>Seleccione un perfil de estudios</option>
                      <option value="Titulado de U.P.N.">Titulado de U.P.N.</option>
                      <option value="Pasante de normal superior">Pasante de normal superior</option>
                      <option value="Pasante de maestría">Pasante de maestría</option>
                      <option value="Pasante de U.P.N.">Pasante de U.P.N.</option>
                    </select>
                  </Field>
                </div>
                <ErrorMessage name="study_profile" class="tag is-warning"/>
              </div>

              <div class="field">
                <label class="label">Lengua</label>
                <div class="select is-fullwidth">
                  <Field name="language" v-slot="{ field }">
                    <select v-bind="field">
                      <option value="" disabled>Selecciona una lengua</option>
                      <option value="Mixteca">Mixteca</option>
                      <option value="Cañada">Cañada</option>
                      <option value="Costa">Costa</option>
                      <option value="Istmo">Istmo</option>
                      <option value="Papaloapan">Papaloapan</option>
                      <option value="Sierra sur">Sierra sur</option>
                      <option value="Sierra norte">Sierra norte</option>
                      <option value="Valles centrales">Valles centrales</option>
                    </select>
                  </Field>
                </div>
                <ErrorMessage name="language" class="tag is-warning"/>
              </div>

              <div class="field">
                <label class="label">Variante de lengua</label>
                <div class="select is-fullwidth">
                  <Field name="language_variant" v-slot="{ field }">
                    <select v-bind="field">
                      <option value="" disabled>Selecciona una variante</option>
                      <option value="Alta">Alta</option>
                      <option value="Baja">Baja</option>
                    </select>
                  </Field>
                </div>
                <ErrorMessage name="language_variant" class="tag is-warning"/>
              </div>

            </div>
          </div>

        </Form>
      </section>

      <!-- Pie del modal -->
      <footer class="modal-card-foot">
        <div class="buttons">
          <button
            type="submit"
            :form="formId"
            :class="{'button is-link': true, 'is-loading': loading }"
            :disabled="loading == true"
          >
            <span v-if="data.id">Actualizar</span>
            <span v-else>Guardar</span>
          </button>

          <button class="button" 
            type="button"
            @click="$emit('close')"
          >
            Cancelar
          </button>
        </div>
      </footer>
    </div>
  </div>

  <!-- Modal para la notificación interna -->
  <internal-notification
    :show="showModalInternalNotification"
    :data="dataInternalNotification"
    @close="showModalInternalNotification = false, loading = false"
  />
</template>