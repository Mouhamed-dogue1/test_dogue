import pb from './pocketbase';
import { logsService } from './logsService';

// Service pour gérer les utilisateurs
export const usersService = {
  // IDs hardcodés des employés (pour fallback si collection inaccessible)
  EMPLOYEE_IDS: {
    'xs8025adulsfb65': { id: 'xs8025adulsfb65', name: 'Yaye fatou kante', email: 'yaye@caisse.com', role: 'employee' },
    '9us055y9yhwzjyd': { id: '9us055y9yhwzjyd', name: 'Aissatou keita', email: 'aissatou@caisse.com', role: 'employee' },
    'w9hz4hjf0oc2gl0': { id: 'w9hz4hjf0oc2gl0', name: 'Samba sy', email: 'sambasy@caisse.com', role: 'employee' },
  },

  // Récupérer tous les employés
  async getAllEmployees() {
    try {
      console.log('📍 getAllEmployees() called - Authentification PocketBase:', pb.authStore?.isValid ? 'OUI' : 'NON');
      let employees = [];
      
      // Essayer d'abord SANS filtre pour voir tous les users
      try {
        console.log('🔍 Tentative 1: Récupération de TOUS les users (sans filtre)...');
        const allUsers = await pb.collection('users').getFullList({
          sort: 'name',
        });
        console.log(`✅ SUCCESS! ${allUsers.length} users trouvés au total`);
        
        // Afficher chaque user pour diagnostiquer
        allUsers.forEach(u => {
          console.log(`  • ${u.name} (role: "${u.role}", email: ${u.email})`);
        });
        
        // Filtrer les employés uniquement
        employees = allUsers.filter(u => {
          const isEmployee = u.role === 'employe' || u.role === 'employé' || u.role === 'employee' || u.role === 'employés' || u.role === 'Employee';
          return isEmployee;
        });
        
        console.log(`✅ Après filtrage: ${employees.length} employés trouvés`);
        if (employees.length > 0) {
          console.log('📋 Employés finaux:', employees.map(e => `${e.name} (ID: ${e.id}, role: ${e.role})`).join(' | '));
          return employees;
        }
      } catch (err) {
        console.error('❌ ERREUR Tentative 1:', err.message);
        console.error('   Code:', err.code);
        console.error('   Status:', err.status);
      }
      
      // Si ça échoue, essayer avec filtre "employe"
      try {
        console.log('🔍 Tentative 2: Récupération avec filtre role="employe"...');
        employees = await pb.collection('users').getFullList({
          filter: 'role = "employe"',
          sort: 'name',
        });
        console.log('✅ Employés trouvés:', employees.length);
        if (employees.length > 0) {
          console.log('📋 Employés:', employees.map(e => `${e.name} (ID: ${e.id})`).join(' | '));
          return employees;
        }
      } catch (err) {
        console.error('❌ ERREUR Tentative 2:', err.message);
      }
      
      // Essayer avec accent "employé"
      try {
        console.log('🔍 Tentative 3: Récupération avec filtre role="employé" (accent)...');
        employees = await pb.collection('users').getFullList({
          filter: 'role = "employé"',
          sort: 'name',
        });
        console.log('✅ Employés trouvés:', employees.length);
        if (employees.length > 0) {
          console.log('📋 Employés:', employees.map(e => `${e.name} (ID: ${e.id})`).join(' | '));
          return employees;
        }
      } catch (err) {
        console.error('❌ ERREUR Tentative 3:', err.message);
      }
      
      // Essayer en anglais "employee"
      try {
        console.log('🔍 Tentative 4: Récupération avec filtre role="employee" (anglais)...');
        employees = await pb.collection('users').getFullList({
          filter: 'role = "employee"',
          sort: 'name',
        });
        console.log('✅ Employés trouvés:', employees.length);
        if (employees.length > 0) {
          console.log('📋 Employés:', employees.map(e => `${e.name} (ID: ${e.id})`).join(' | '));
          return employees;
        }
      } catch (err) {
        console.error('❌ ERREUR Tentative 4:', err.message);
      }
      
      // FALLBACK: Utiliser les IDs hardcodés connus des employés
      console.warn('⚠️ Aucune tentative n\'a réussi, utilisation du FALLBACK (IDs hardcodés)...');
      const fallbackEmployees = Object.values(this.EMPLOYEE_IDS);
      console.log(`✅ FALLBACK: ${fallbackEmployees.length} employés retournés`);
      fallbackEmployees.forEach(e => {
        console.log(`  • ${e.name} (ID: ${e.id})`);
      });
      return fallbackEmployees;
    } catch (error) {
      console.error('❌ ERREUR GLOBALE getAllEmployees:', error);
      // Dernier recours: retourner les employés hardcodés même en cas d'erreur
      console.warn('⚠️ Erreur globale, retour des employés hardcodés en dernier recours');
      return Object.values(this.EMPLOYEE_IDS);
    }
  },

  // Récupérer un map ID -> Name pour lookup rapide
  async getEmployeeNameMap() {
    try {
      const employees = await this.getAllEmployees();
      const map = {};
      employees.forEach(emp => {
        map[emp.id] = emp.name;
      });
      console.log('📋 Employee name map créé:', map);
      return map;
    } catch (error) {
      console.error('❌ Erreur création employee map:', error);
      return {};
    }
  },

  // Récupérer un utilisateur
  async getUser(id) {
    try {
      return await pb.collection('users').getOne(id);
    } catch (error) {
      throw error;
    }
  },

  // Créer un employé (admin)
  async createEmployee(email, password, name) {
    try {
      const user = await pb.collection('users').create({
        email,
        password,
        passwordConfirm: password,
        name,
        role: 'employe',
        isActive: true,
      });
      await logsService.log(`Employé créé: ${name}`);
      return user;
    } catch (error) {
      throw error;
    }
  },

  // Désactiver un employé
  async deactivateEmployee(id) {
    try {
      const user = await pb.collection('users').update(id, {
        isActive: false,
      });
      await logsService.log(`Employé désactivé`);
      return user;
    } catch (error) {
      throw error;
    }
  },

  // Activer un employé
  async activateEmployee(id) {
    try {
      const user = await pb.collection('users').update(id, {
        isActive: true,
      });
      await logsService.log(`Employé activé`);
      return user;
    } catch (error) {
      throw error;
    }
  },

  // Mettre à jour un employé
  async updateEmployee(id, data) {
    try {
      const user = await pb.collection('users').update(id, data);
      await logsService.log(`Employé modifié: ${user.name}`);
      return user;
    } catch (error) {
      throw error;
    }
  },
};
