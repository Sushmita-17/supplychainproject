import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  TableSortLabel,
  TextField,
  InputAdornment,
  IconButton,
  Button,
  Chip,
  Typography,
  Grid,
  Menu,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Tooltip,
  Alert,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  Search,
  FilterList,
  Inventory,
  Warning,
  CheckCircle,
  Edit,
  Delete,
  Visibility,
  Add,
  Download,
  Print,
  Refresh,
  MoreVert,
  ArrowUpward,
  ArrowDownward,
  Category,
  LocationOn,
  BarChart,
  LocalShipping
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const StyledTableRow = styled(TableRow)(({ theme }) => ({
  '&:hover': {
    backgroundColor: theme.palette.action.hover,
    cursor: 'pointer'
  },
  '&.low-stock': {
    backgroundColor: theme.palette.warning.light + '20',
    '&:hover': {
      backgroundColor: theme.palette.warning.light + '40',
    }
  },
  '&.out-of-stock': {
    backgroundColor: theme.palette.error.light + '20',
    '&:hover': {
      backgroundColor: theme.palette.error.light + '40',
    }
  }
}));

const StockLevelBar = ({ current, min, max }) => {
  const percentage = (current / max) * 100;
  let color = '#4caf50'; // Green
  
  if (current <= min) {
    color = '#f44336'; // Red
  } else if (current <= min * 2) {
    color = '#ff9800'; // Orange
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
      <Box sx={{ width: '60%', mr: 1 }}>
        <Box
          sx={{
            width: '100%',
            height: 8,
            backgroundColor: '#e0e0e0',
            borderRadius: 4,
            overflow: 'hidden'
          }}
        >
          <Box
            sx={{
              width: `${Math.min(percentage, 100)}%`,
              height: '100%',
              backgroundColor: color,
              borderRadius: 4
            }}
          />
        </Box>
      </Box>
      <Typography variant="body2" sx={{ minWidth: 40 }}>
        {current}/{max}
      </Typography>
    </Box>
  );
};

const StockList = () => {
  const navigate = useNavigate();
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [order, setOrder] = useState('desc');
  const [orderBy, setOrderBy] = useState('stockLevel');
  const [filterAnchorEl, setFilterAnchorEl] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [selectedStock, setSelectedStock] = useState(null);
  const [actionMenuAnchor, setActionMenuAnchor] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [stockToDelete, setStockToDelete] = useState(null);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);

  useEffect(() => {
    fetchStocks();
    fetchFilters();
  }, []);

  const fetchStocks = async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:5000/api/inventory', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStocks(response.data);
      setError(null);
    } catch (err) {
      console.error('Error fetching stocks:', err);
      setError('Failed to load stock data');
      
      setStocks(mockStocks);
    } finally {
      setLoading(false);
    }
  };

  const fetchFilters = async () => {
    
    try {
      const [categoriesRes, locationsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/categories'),
        axios.get('http://localhost:5000/api/locations')
      ]);
      setCategories(categoriesRes.data);
      setLocations(locationsRes.data);
    } catch (err) {
     
      setCategories(['Electronics', 'Office Supplies', 'Furniture', 'Raw Materials']);
      setLocations(['Warehouse A', 'Warehouse B', 'Store Front', 'Remote Storage']);
    }
  };

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
    setPage(0);
  };

  const handleSort = (property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleFilterClick = (event) => {
    setFilterAnchorEl(event.currentTarget);
  };

  const handleFilterClose = () => {
    setFilterAnchorEl(null);
  };

  const handleStatusFilterChange = (event) => {
    setStatusFilter(event.target.value);
    setPage(0);
  };

  const handleCategoryFilterChange = (event) => {
    setCategoryFilter(event.target.value);
    setPage(0);
  };

  const handleLocationFilterChange = (event) => {
    setLocationFilter(event.target.value);
    setPage(0);
  };

  const handleActionMenuOpen = (event, stock) => {
    setActionMenuAnchor(event.currentTarget);
    setSelectedStock(stock);
  };

  const handleActionMenuClose = () => {
    setActionMenuAnchor(null);
    setSelectedStock(null);
  };

  const handleViewDetails = (stock) => {
    navigate(`/inventory/${stock.id}`);
  };

  const handleEdit = (stock) => {
    navigate(`/inventory/edit/${stock.id}`);
  };

  const handleDeleteClick = (stock) => {
    setStockToDelete(stock);
    setDeleteDialogOpen(true);
    handleActionMenuClose();
  };

  const handleDeleteConfirm = async () => {
    try {
      await axios.delete(`http://localhost:5000/api/inventory/${stockToDelete.id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStocks(stocks.filter(stock => stock.id !== stockToDelete.id));
      setDeleteDialogOpen(false);
      setStockToDelete(null);
    } catch (err) {
      console.error('Error deleting stock:', err);
      alert('Failed to delete stock item');
    }
  };

  const handleAddStock = () => {
    navigate('/inventory/add');
  };

  const handleExport = () => {
    // Export functionality
    console.log('Exporting stock data...');
  };

  const handlePrint = () => {
    window.print();
  };

  const getStockStatus = (stock) => {
    if (stock.currentStock === 0) return 'out-of-stock';
    if (stock.currentStock <= stock.minStock) return 'low-stock';
    return 'in-stock';
  };

  const getStatusChip = (stock) => {
    const status = getStockStatus(stock);
    
    switch (status) {
      case 'out-of-stock':
        return (
          <Chip
            icon={<Warning />}
            label="Out of Stock"
            color="error"
            size="small"
            variant="outlined"
          />
        );
      case 'low-stock':
        return (
          <Chip
            icon={<Warning />}
            label="Low Stock"
            color="warning"
            size="small"
            variant="outlined"
          />
        );
      default:
        return (
          <Chip
            icon={<CheckCircle />}
            label="In Stock"
            color="success"
            size="small"
            variant="outlined"
/>
        );
    }
};

const filteredStocks = stocks.filter((stock) => {
    const matchesSearch = 
      stock.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      stock.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      stock.category.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = 
      statusFilter === 'all' ||
      (statusFilter === 'low' && stock.currentStock <= stock.minStock && stock.currentStock > 0) ||
      (statusFilter === 'out' && stock.currentStock === 0) ||
      (statusFilter === 'in' && stock.currentStock > stock.minStock);
    
    const matchesCategory = 
      categoryFilter === 'all' || stock.category === categoryFilter;
    
    const matchesLocation = 
      locationFilter === 'all' || stock.location === locationFilter;
    
    return matchesSearch && matchesStatus && matchesCategory && matchesLocation;
  });

  const sortedStocks = filteredStocks.sort((a, b) => {
    let aValue, bValue;
    
    if (orderBy === 'stockLevel') {
      aValue = a.currentStock / a.maxStock;
      bValue = b.currentStock / b.maxStock;
    } else {
      aValue = a[orderBy];
      bValue = b[orderBy];
    }
    
    if (order === 'asc') {
      return aValue < bValue ? -1 : 1;
    } else {
      return aValue > bValue ? -1 : 1;
    }
  });

  const paginatedStocks = sortedStocks.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  // Calculate statistics
  const totalValue = stocks.reduce((sum, stock) => sum + (stock.currentStock * stock.unitPrice), 0);
  const lowStockCount = stocks.filter(stock => stock.currentStock <= stock.minStock && stock.currentStock > 0).length;
  const outOfStockCount = stocks.filter(stock => stock.currentStock === 0).length;

  if (loading) {
    return (
      <Box sx={{ width: '100%', mt: 4 }}>
        <LinearProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
     
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h4" gutterBottom>
            <Inventory sx={{ verticalAlign: 'middle', mr: 2 }} />
            Stock Inventory
          </Typography>
          <Box>
            <Button
              startIcon={<Add />}
              variant="contained"
              onClick={handleAddStock}
              sx={{ mr: 1 }}
            >
              Add Product
            </Button>
            <Button
              startIcon={<Refresh />}
              onClick={fetchStocks}
              sx={{ mr: 1 }}
            >
              Refresh
            </Button>
          </Box>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h6" color="primary">
                {stocks.length}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Total Products
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h6" color="error">
                {outOfStockCount}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Out of Stock
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h6" color="warning.main">
                {lowStockCount}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Low Stock
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h6" color="success.main">
                ${totalValue.toLocaleString()}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Total Value
              </Typography>
            </Paper>
          </Grid>
        </Grid>

       
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                placeholder="Search products by name, SKU, or category..."
                value={searchTerm}
                onChange={handleSearchChange}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} md={8}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <FormControl size="small" sx={{ minWidth: 120 }}>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={statusFilter}
                    label="Status"
                    onChange={handleStatusFilterChange}
                  >
                    <MenuItem value="all">All Status</MenuItem>
                    <MenuItem value="in">In Stock</MenuItem>
                    <MenuItem value="low">Low Stock</MenuItem>
                    <MenuItem value="out">Out of Stock</MenuItem>
                  </Select>
                </FormControl>

                <FormControl size="small" sx={{ minWidth: 140 }}>
                  <InputLabel>Category</InputLabel>
                  <Select
                    value={categoryFilter}
                    label="Category"
                    onChange={handleCategoryFilterChange}
                  >
                    <MenuItem value="all">All Categories</MenuItem>
                    {categories.map((category) => (
                      <MenuItem key={category} value={category}>
                        {category}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl size="small" sx={{ minWidth: 140 }}>
                  <InputLabel>Location</InputLabel>
                  <Select
                    value={locationFilter}
                    label="Location"
                    onChange={handleLocationFilterChange}
                  >
                    <MenuItem value="all">All Locations</MenuItem>
                    {locations.map((location) => (
                      <MenuItem key={location} value={location}>
                        {location}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Box sx={{ flexGrow: 1 }} />

                <Button
                  startIcon={<Download />}
                  onClick={handleExport}
                  variant="outlined"
                >
                  Export
                </Button>
                <Button
                  startIcon={<Print />}
                  onClick={handlePrint}
                  variant="outlined"
                >
                  Print
                </Button>
              </Box>
            </Grid>
          </Grid>
        </Paper>
      </Box>

      {/* Stock Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>
                <TableSortLabel
                  active={orderBy === 'productName'}
                  direction={orderBy === 'productName' ? order : 'asc'}
                  onClick={() => handleSort('productName')}
                >
                  Product Name
                </TableSortLabel>
              </TableCell>
              <TableCell>SKU</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Location</TableCell>
              <TableCell>
                <TableSortLabel
                  active={orderBy === 'stockLevel'}
                  direction={orderBy === 'stockLevel' ? order : 'asc'}
                  onClick={() => handleSort('stockLevel')}
                >
                  Stock Level
                </TableSortLabel>
              </TableCell>
              <TableCell>Min/Max</TableCell>
              <TableCell>Unit Price</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Last Updated</TableCell>
              <TableCell align="center">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedStocks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} align="center" sx={{ py: 4 }}>
                  <Typography color="textSecondary">
                    No stock items found
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedStocks.map((stock) => (
                <StyledTableRow
                  key={stock.id}
                  className={getStockStatus(stock)}
                >
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: 1,
                          backgroundColor: 'grey.100',
                          mr: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Inventory />
                      </Box>
                      <Box>
                        <Typography variant="body1" fontWeight="medium">
                          {stock.productName}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          {stock.supplier}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={stock.sku}
                      size="small"
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      icon={<Category />}
                      label={stock.category}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <LocationOn sx={{ mr: 0.5, fontSize: 16 }} />
                      {stock.location}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <StockLevelBar
                      current={stock.currentStock}
                      min={stock.minStock}
                      max={stock.maxStock}
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {stock.minStock} / {stock.maxStock}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body1" fontWeight="medium">
                      ${stock.unitPrice.toFixed(2)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {getStatusChip(stock)}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {new Date(stock.lastUpdated).toLocaleDateString()}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <IconButton
                      size="small"
                      onClick={(e) => handleActionMenuOpen(e, stock)}
                    >
                      <MoreVert />
                    </IconButton>
                  </TableCell>
                </StyledTableRow>
              ))
            )}
          </TableBody>
        </Table>
        <TablePagination
          rowsPerPageOptions={[5, 10, 25, 50]}
          component="div"
          count={filteredStocks.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />
      </TableContainer>

     
      <Menu
        anchorEl={actionMenuAnchor}
        open={Boolean(actionMenuAnchor)}
        onClose={handleActionMenuClose}
      >
        <MenuItem onClick={() => handleViewDetails(selectedStock)}>
          <Visibility sx={{ mr: 1 }} /> View Details
        </MenuItem>
        <MenuItem onClick={() => handleEdit(selectedStock)}>
          <Edit sx={{ mr: 1 }} /> Edit
        </MenuItem>
        <MenuItem onClick={() => handleDeleteClick(selectedStock)}>
          <Delete sx={{ mr: 1 }} /> Delete
        </MenuItem>
      </Menu>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      >cd
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{stockToDelete?.productName}"? 
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleDeleteConfirm}
            color="error"
            variant="contained"
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};


const mockStocks = [
  {
    id: 1,
    productName: ' Pro X1',
    sku: 'ELEC-LP-X1',
    category: '',
    supplier: 'TechCorp Inc.',
    location: 'Warehouse A',
    currentStock: 15,
    minStock: 20,
    maxStock: 100,
    unitPrice: 1299.99,
    lastUpdated: '2024-01-15'
  },
  {
    id: 2,
    productName: 'Wireless Mouse',
    sku: 'ACC-WM-2024',
    category: 'Electronics',
    supplier: 'Peripherals Co.',
    location: 'Store Front',
    currentStock: 120,
    minStock: 50,
    maxStock: 200,
    unitPrice: 24.99,
    lastUpdated: '2024-01-14'
  },
  {
    id: 3,
    productName: 'Office Chair',
    sku: 'FURN-OC-EX',
    category: 'Furniture',
    supplier: 'Comfort Works',
    location: 'Warehouse B',
    currentStock: 0,
    minStock: 5,
    maxStock: 30,
    unitPrice: 299.99,
    lastUpdated: '2024-01-13'
  },
  {
    id: 4,
    productName: 'A4 Printer Paper',
    sku: 'OFF-PP-A4',
    category: 'Office Supplies',
    supplier: 'PaperWorks Ltd.',
    location: 'Warehouse A',
    currentStock: 45,
    minStock: 30,
    maxStock: 150,
    unitPrice: 12.50,
    lastUpdated: '2024-01-12'
  },
  {
    id: 5,
    productName: 'Steel Bolts 5mm',
    sku: 'RAW-SB-5',
    category: 'Raw Materials',
    supplier: 'MetalWorks Inc.',
    location: 'Remote Storage',
    currentStock: 8,
    minStock: 100,
    maxStock: 500,
    unitPrice: 0.25,
    lastUpdated: '2024-01-11'
  },
  {
    id: 6,
    productName: 'Mechanical Keyboard',
    sku: 'ACC-MK-RGB',
    category: 'Electronics',
    supplier: 'Gaming Gear Co.',
    location: 'Store Front',
    currentStock: 25,
    minStock: 15,
    maxStock: 80,
    unitPrice: 89.99,
    lastUpdated: '2024-01-10'
  },
  {
    id: 7,
    productName: 'Desk Lamp',
    sku: 'FURN-DL-LED',
    category: 'Furniture',
    supplier: 'Lighting Solutions',
    location: 'Warehouse B',
    currentStock: 60,
    minStock: 20,
    maxStock: 100,
    unitPrice: 34.99,
    lastUpdated: '2024-01-09'
  },
  {
    id: 8,
    productName: 'Stapler Pro',
    sku: 'OFF-ST-PRO',
    category: 'Office Supplies',
    supplier: 'Office Essentials',
    location: 'Warehouse A',
    currentStock: 18,
    minStock: 25,
    maxStock: 100,
    unitPrice: 8.99,
    lastUpdated: '2024-01-08'
  }
];

export default StockList;