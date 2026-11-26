import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, FolderPlus, Clock, UtensilsCrossed } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, resolveImageUrl, FALLBACK_FOOD_IMG } from '../../utils/format';

export default function FoodCategoryManagementPage() {
  const { user } = useAuth();
  const canManageCategories = ['Admin', 'Manager'].includes(user?.role);

  const [tab, setTab] = useState('foods');
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [page, setPage] = useState(1);

  // Food Modal
  const [foodModalOpen, setFoodModalOpen] = useState(false);
  const [editingFood, setEditingFood] = useState(null);
  const [foodForm, setFoodForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    image: '',
    isVeg: true,
    preparationTime: 15,
    isAvailable: true,
    isFeatured: false,
    tags: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [savingFood, setSavingFood] = useState(false);

  // Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', description: '', displayOrder: 0, isActive: true });

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCategories = async () => {
    const res = await api.get('/categories');
    setCategories(res.data.data || []);
  };

  const loadFoods = async () => {
    setLoading(true);
    try {
      const res = await api.get('/foods', {
        params: {
          page,
          limit: 9,
          search: search || undefined,
          category: categoryFilter || undefined,
          maxPrice: maxPrice || undefined,
        },
      });
      setFoods(res.data.data || []);
      setMeta(res.data.meta || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      toast.error('Failed to load food items');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadFoods();
  }, [page, search, categoryFilter, maxPrice]);

  const openFoodModal = (food = null) => {
    setEditingFood(food);
    setImageFile(null);
    if (food) {
      setFoodForm({
        name: food.name,
        description: food.description,
        price: food.price,
        category: food.category?._id || food.category || '',
        image: food.image || '',
        isVeg: food.isVeg,
        preparationTime: food.preparationTime,
        isAvailable: food.isAvailable,
        isFeatured: food.isFeatured,
        tags: (food.tags || []).join(', '),
      });
    } else {
      setFoodForm({
        name: '',
        description: '',
        price: '',
        category: categories[0]?._id || '',
        image: '',
        isVeg: true,
        preparationTime: 15,
        isAvailable: true,
        isFeatured: false,
        tags: '',
      });
    }
    setFoodModalOpen(true);
  };

  const handleSaveFood = async (e) => {
    e.preventDefault();
    setSavingFood(true);
    try {
      const formData = new FormData();
      Object.entries(foodForm).forEach(([k, v]) => formData.append(k, v));
      if (imageFile) {
        formData.append('image', imageFile);
      }

      if (editingFood) {
        await api.put(`/foods/${editingFood._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Food item updated');
      } else {
        await api.post('/foods', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Food item added');
      }
      setFoodModalOpen(false);
      loadFoods();
      loadCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save food');
    } finally {
      setSavingFood(false);
    }
  };

  const toggleAvailability = async (food) => {
    try {
      await api.put(`/foods/${food._id}`, { isAvailable: !food.isAvailable });
      toast.success(`${food.name} marked ${!food.isAvailable ? 'Available' : 'Unavailable'}`);
      loadFoods();
    } catch {
      toast.error('Failed to toggle availability');
    }
  };

  const openCatModal = (cat = null) => {
    setEditingCat(cat);
    if (cat) {
      setCatForm({
        name: cat.name,
        description: cat.description || '',
        displayOrder: cat.displayOrder || 0,
        isActive: cat.isActive,
      });
    } else {
      setCatForm({ name: '', description: '', displayOrder: categories.length + 1, isActive: true });
    }
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCat) {
        await api.put(`/categories/${editingCat._id}`, catForm);
        toast.success('Category updated');
      } else {
        await api.post('/categories', catForm);
        toast.success('Category created');
      }
      setCatModalOpen(false);
      loadCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save category');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'food') {
        await api.delete(`/foods/${deleteTarget.item._id}`);
        toast.success('Food deleted');
        loadFoods();
      } else {
        await api.delete(`/categories/${deleteTarget.item._id}`);
        toast.success('Category deleted');
      }
      loadCategories();
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Food & Category Management</h1>
          <p className="text-sm text-slate-500">
            Manage dishes, pricing, Multer image uploads, preparation times, and categories.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canManageCategories && (
            <button
              onClick={() => openCatModal()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <FolderPlus className="h-4 w-4 text-orange-500" />
              Add Category
            </button>
          )}
          <button
            onClick={() => openFoodModal()}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-orange-600 transition"
          >
            <Plus className="h-4 w-4" />
            Add Food Item
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setTab('foods')}
          className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
            tab === 'foods' ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Food Items ({meta.total})
        </button>
        <button
          onClick={() => setTab('categories')}
          className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
            tab === 'categories' ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Categories ({categories.length})
        </button>
      </div>

      {tab === 'foods' ? (
        <>
          {/* Filter Bar */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Search foods by name, description, or tag..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => {
                setPage(1);
                setCategoryFilter(e.target.value);
              }}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => {
                setPage(1);
                setMaxPrice(e.target.value);
              }}
              placeholder="Max Price (₹)"
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          {loading ? (
            <LoadingSpinner text="Loading menu items..." />
          ) : foods.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
              <UtensilsCrossed className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-2 font-semibold text-slate-700">No food items match your filters</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {foods.map((food) => (
                <div
                  key={food._id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-md transition"
                >
                  <div className="relative h-44 bg-slate-100">
                    <img
                      src={resolveImageUrl(food.image)}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_FOOD_IMG;
                      }}
                      alt={food.name}
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={`absolute left-3 top-3 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        food.isVeg ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                      }`}
                    >
                      {food.isVeg ? 'VEG' : 'NON-VEG'}
                    </span>
                    <button
                      onClick={() => toggleAvailability(food)}
                      className={`absolute right-3 top-3 rounded-lg px-2.5 py-1 text-[11px] font-bold shadow ${
                        food.isAvailable
                          ? 'bg-white/95 text-emerald-700'
                          : 'bg-slate-900/90 text-rose-300'
                      }`}
                    >
                      {food.isAvailable ? 'Available' : 'Out of Stock'}
                    </button>
                  </div>

                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-orange-600">
                          {food.category?.name || 'Uncategorized'}
                        </p>
                        <h3 className="font-bold text-slate-900">{food.name}</h3>
                      </div>
                      <span className="text-base font-extrabold text-slate-900">
                        {formatCurrency(food.price)}
                      </span>
                    </div>

                    <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">{food.description}</p>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-orange-500" />
                        {food.preparationTime} mins
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openFoodModal(food)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {canManageCategories && (
                          <button
                            onClick={() => setDeleteTarget({ type: 'food', item: food })}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Pagination
            page={meta.page}
            pages={meta.pages}
            total={meta.total}
            onPageChange={(p) => setPage(p)}
          />
        </>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Category Name</th>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3">Items</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((cat) => (
                <tr key={cat._id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-semibold text-slate-500">#{cat.displayOrder}</td>
                  <td className="px-5 py-3.5 font-bold text-slate-900">{cat.name}</td>
                  <td className="px-5 py-3.5 text-slate-600">{cat.description || '-'}</td>
                  <td className="px-5 py-3.5 font-semibold text-orange-600">{cat.foodCount} dishes</td>
                  <td className="px-5 py-3.5 text-right space-x-2">
                    {canManageCategories && (
                      <>
                        <button
                          onClick={() => openCatModal(cat)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-100"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget({ type: 'category', item: cat })}
                          className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Food Modal */}
      <Modal
        isOpen={foodModalOpen}
        onClose={() => setFoodModalOpen(false)}
        title={editingFood ? 'Edit Food Item' : 'Add New Food Item'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveFood} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Food Name</label>
              <input
                type="text"
                required
                value={foodForm.name}
                onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Category</label>
              <select
                required
                value={foodForm.category}
                onChange={(e) => setFoodForm({ ...foodForm, category: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Price (₹)</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={foodForm.price}
                onChange={(e) => setFoodForm({ ...foodForm, price: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Prep Time (minutes)
              </label>
              <input
                type="number"
                required
                min="1"
                value={foodForm.preparationTime}
                onChange={(e) => setFoodForm({ ...foodForm, preparationTime: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Description</label>
            <textarea
              required
              rows={2}
              value={foodForm.description}
              onChange={(e) => setFoodForm({ ...foodForm, description: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Upload Food Image (Multer)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Or Image URL
              </label>
              <input
                type="text"
                value={foodForm.image}
                onChange={(e) => setFoodForm({ ...foodForm, image: e.target.value })}
                placeholder="https://..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={foodForm.tags}
              onChange={(e) => setFoodForm({ ...foodForm, tags: e.target.value })}
              placeholder="spicy, bestseller, chef-special"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={foodForm.isVeg}
                onChange={(e) => setFoodForm({ ...foodForm, isVeg: e.target.checked })}
                className="h-4 w-4 accent-orange-500"
              />
              Vegetarian Dish
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={foodForm.isAvailable}
                onChange={(e) => setFoodForm({ ...foodForm, isAvailable: e.target.checked })}
                className="h-4 w-4 accent-orange-500"
              />
              Available on Menu
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={foodForm.isFeatured}
                onChange={(e) => setFoodForm({ ...foodForm, isFeatured: e.target.checked })}
                className="h-4 w-4 accent-orange-500"
              />
              Featured on Homepage
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setFoodModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingFood}
              className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white hover:bg-orange-600"
            >
              {savingFood ? 'Saving...' : editingFood ? 'Update Food' : 'Create Food'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Category Modal */}
      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Edit Category' : 'Add New Category'}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Name</label>
            <input
              type="text"
              required
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Description</label>
            <textarea
              rows={2}
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Display Order
            </label>
            <input
              type="number"
              value={catForm.displayOrder}
              onChange={(e) => setCatForm({ ...catForm, displayOrder: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white hover:bg-orange-600"
            >
              Save Category
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title={`Delete ${deleteTarget?.type === 'food' ? 'Food Item' : 'Category'}?`}
        message={`Are you sure you want to delete "${deleteTarget?.item?.name}"? This action cannot be undone.`}
        confirmText="Delete"
      />
    </div>
  );
}

