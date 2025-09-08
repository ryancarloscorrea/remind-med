/**
 * Modelo para contatos
 * @typedef {Object} Contact
 * @property {string} id - ID único do contato
 * @property {string} name - Nome do contato
 * @property {string} phone - Número do telefone em formato E.164 sem + (ex: 5567999999999)
 */

/**
 * Classe para validação e manipulação de contatos
 */
export class Contact {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.phone = data.phone;
  }

  /**
   * Valida os dados do contato
   * @param {Object} data - Dados do contato
   * @returns {boolean} - Verdadeiro se válido
   */
  static validate(data) {
    if (!data.name || typeof data.name !== 'string' || data.name.trim().length === 0) {
      throw new Error('Nome é obrigatório');
    }

    if (!data.phone || typeof data.phone !== 'string') {
      throw new Error('Telefone é obrigatório');
    }

    // Validar formato E.164 sem +
    const phoneRegex = /^\d{10,15}$/;
    if (!phoneRegex.test(data.phone)) {
      throw new Error('Telefone deve estar no formato E.164 sem + (ex: 5567999999999)');
    }

    return true;
  }

  /**
   * Cria um contato validado
   * @param {Object} data - Dados do contato
   * @returns {Contact} - Instância do contato
   */
  static create(data) {
    this.validate(data);
    return new Contact(data);
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      phone: this.phone
    };
  }
}
