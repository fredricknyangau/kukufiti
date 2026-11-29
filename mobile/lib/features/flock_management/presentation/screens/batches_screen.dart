import 'package:mobile/shared/widgets/custom_divider.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:dio/dio.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:mobile/app/theme/app_theme.dart';

import 'package:mobile/core/network/api_client.dart';
import 'package:mobile/core/network/api_endpoints.dart';
import 'package:mobile/core/utils/toast_service.dart';
import 'package:mobile/core/utils/error_handler.dart';
import 'package:mobile/shared/providers/data_providers.dart';
import 'package:mobile/shared/widgets/app_drawer.dart';
import 'package:mobile/shared/widgets/custom_card.dart';
import 'package:mobile/shared/widgets/custom_input.dart';
import 'package:mobile/shared/widgets/custom_button.dart';
import 'package:mobile/core/models/broiler_models.dart';
import 'package:mobile/core/constants/broiler_constants.dart';

class BatchesScreen extends ConsumerWidget {
  const BatchesScreen({super.key});

  String _getFriendlyDate(DateTime? date) {
    if (date == null) return 'N/A';
    try {
      final now = DateTime.now();
      final difference = now.difference(date).inDays;

      if (difference == 0) return 'Today';
      if (difference == 1) return 'Yesterday';
      if (difference < 7) return '$difference days ago';
      if (difference < 30) return '${(difference / 7).round()} weeks ago';
      return DateFormat('MMM dd, yyyy').format(date);
    } catch (_) {
      return 'N/A';
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final broilerState = ref.watch(broilerProvider);
    final profileAsync = ref.watch(profileProvider);
    final theme = Theme.of(context);
    final customColors = theme.extension<CustomColors>()!;
    final farms = ref.watch(farmsProvider).value ?? [];
    final user = profileAsync.value;
    final canEdit = user?.canEdit ?? false;

    return Scaffold(
      drawer: const AppDrawer(),
      appBar: AppBar(
        title: const Text('Batch Management', style: TextStyle(fontWeight: FontWeight.bold)),
      ),
      body: RefreshIndicator(
        onRefresh: () => ref.read(broilerProvider.notifier).fetchBatches(),
        child: broilerState.isLoading && broilerState.batches.isEmpty
            ? const Center(child: CircularProgressIndicator())
            : broilerState.error != null
                ? ListView(
                    children: [
                      SizedBox(height: MediaQuery.of(context).size.height * 0.3),
                      Center(
                        child: Text(
                          'Error: ${broilerState.error}',
                          style: TextStyle(color: theme.colorScheme.error),
                        ),
                      ),
                    ],
                  )
                : broilerState.batches.isEmpty
                ? ListView(
                    children: [
                      SizedBox(height: MediaQuery.of(context).size.height * 0.3),
                      Center(
                        child: Text(
                          'No batches found.',
                          style: theme.textTheme.bodyLarge?.copyWith(
                            color: theme.colorScheme.onSurface.withAlpha(180),
                          ),
                        ),
                      ),
                    ],
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: broilerState.batches.length,
                    itemBuilder: (context, index) {
                      final batch = broilerState.batches[index];
                      final startDate = batch.commencementDate;
                      
                      // Note: Assuming farm linking still uses dynamic farm list for now
                      // as farm model wasn't in the provided list
                      final farm = farms.firstWhere((f) => f['id'].toString() == batch.sourceLocation, orElse: () => null);
                      final farmName = farm != null ? farm['name'] : null;

                      int daysElapsed = DateTime.now().difference(startDate).inDays;

                      final status = batch.status.toLowerCase();
                      Color statusColor;
                      switch (status) {
                        case 'active': statusColor = customColors.success!; break;
                        case 'completed': statusColor = customColors.info!; break;
                        case 'sold': statusColor = customColors.warning!; break;
                        default: statusColor = customColors.neutral!;
                      }

                      return Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: CustomCard(
                          isPremium: true,
                          child: InkWell(
                            onTap: () {
                              HapticFeedback.selectionClick();
                              ref.read(broilerProvider.notifier).selectBatch(batch);
                              context.push('/batch/${batch.id}');
                            },
                            borderRadius: BorderRadius.circular(16),
                            child: Padding(
                              padding: const EdgeInsets.all(16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Container(
                                        padding: const EdgeInsets.all(12),
                                        decoration: BoxDecoration(
                                          color: theme.colorScheme.primary.withAlpha(25),
                                          borderRadius: BorderRadius.circular(8),
                                        ),
                                        child: Icon(LucideIcons.layers, color: theme.colorScheme.primary),
                                      ),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              batch.name,
                                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                                            ),
                                            if (farmName != null)
                                              Padding(
                                                padding: const EdgeInsets.only(top: 4),
                                                child: Text(
                                                  'Farm: $farmName',
                                                  style: TextStyle(
                                                    color: theme.colorScheme.primary,
                                                    fontSize: 12,
                                                    fontWeight: FontWeight.bold,
                                                    letterSpacing: 0.2,
                                                  ),
                                                ),
                                              ),
                                            const SizedBox(height: 4),
                                            Text(
                                              'Started: ${_getFriendlyDate(startDate)}',
                                              style: TextStyle(color: theme.colorScheme.onSurface.withAlpha(160), fontSize: 13),
                                            ),
                                          ],
                                        ),
                                      ),
                                      if (canEdit)
                                        PopupMenuButton<String>(
                                          onSelected: (value) async {
                                            if (value == 'edit') {
                                              _showAddBatchSheet(context, ref, batch: batch);
                                            } else if (value == 'delete') {
                                              final confirm = await showDialog<bool>(
                                                context: context,
                                                builder: (context) => AlertDialog(
                                                  title: const Text('Delete Batch?'),
                                                  content: const Text('This action cannot be undone.'),
                                                  actions: [
                                                    TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
                                                    TextButton(
                                                      onPressed: () {
                                                        HapticFeedback.mediumImpact();
                                                        Navigator.pop(context, true);
                                                      },
                                                      child: Text('Delete', style: TextStyle(color: theme.colorScheme.error))
                                                    ),
                                                  ],
                                                ),
                                              );
                                              if (confirm == true) {
                                                try {
                                                  await ApiClient.instance.delete('${ApiEndpoints.batches}${batch.id}');
                                                  ref.read(broilerProvider.notifier).fetchBatches();
                                                } catch (e) {
                                                  if (context.mounted) ToastService.showError(context, 'Failed to delete: $e');
                                                }
                                              }
                                            }
                                          },
                                          itemBuilder: (context) => [
                                            const PopupMenuItem(value: 'edit', child: Text('Edit')),
                                            PopupMenuItem(value: 'delete', child: Text('Delete', style: TextStyle(color: theme.colorScheme.error))),
                                          ],
                                        ),
                                    ],
                                  ),
                                  const Padding(
                                    padding: EdgeInsets.symmetric(vertical: 12),
                                    child: CustomDivider(height: 1),
                                  ),
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Row(
                                        children: [
                                          Icon(LucideIcons.users, size: 16, color: theme.colorScheme.primary),
                                          const SizedBox(width: 6),
                                          Text(
                                            '${batch.initialChicks} Birds',
                                            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500),
                                          ),
                                        ],
                                      ),
                                      if (daysElapsed > 0)
                                        Row(
                                          children: [
                                            Icon(LucideIcons.calendar, size: 16, color: theme.colorScheme.secondary),
                                            const SizedBox(width: 6),
                                            Text(
                                              'Day $daysElapsed',
                                              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500),
                                            ),
                                          ],
                                        ),
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                        decoration: BoxDecoration(
                                          color: statusColor.withAlpha(25),
                                          borderRadius: BorderRadius.circular(20),
                                          border: Border.all(color: statusColor.withAlpha(80)),
                                        ),
                                        child: Text(
                                          status.toUpperCase(),
                                          style: TextStyle(color: statusColor, fontSize: 11, fontWeight: FontWeight.bold),
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      );
                    },
                  ),
      ),
      floatingActionButton: canEdit 
          ? FloatingActionButton(
              onPressed: () {
                HapticFeedback.lightImpact();
                _showAddBatchSheet(context, ref);
              },
              backgroundColor: theme.colorScheme.primary,
              foregroundColor: theme.colorScheme.onPrimary,
              child: const Icon(LucideIcons.plus),
            )
          : null,
    );
  }

  void _showAddBatchSheet(BuildContext context, WidgetRef ref, {Batch? batch}) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (context) => _AddBatchSheet(batch: batch),
    );
  }
}

class _AddBatchSheet extends ConsumerStatefulWidget {
  final Batch? batch;
  const _AddBatchSheet({this.batch});

  @override
  ConsumerState<_AddBatchSheet> createState() => _AddBatchSheetState();
}

class _AddBatchSheetState extends ConsumerState<_AddBatchSheet> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _sizeController = TextEditingController();
  final _costController = TextEditingController();
  final _sourceLocationController = TextEditingController();
  final _hatcherySourceController = TextEditingController();
  final _notesController = TextEditingController();
  String _breed = breedsWithWeightStandards.first['value']!;
  String _status = 'active';
  DateTime? _startDate = DateTime.now();
  DateTime? _expectedEndDate;
  bool _isLoading = false;
  String? _selectedFarmId;

  @override
  void initState() {
    super.initState();
    if (widget.batch != null) {
      _nameController.text = widget.batch!.name;
      _sizeController.text = widget.batch!.initialChicks.toString();
      _costController.text = widget.batch!.costPerChick.toString();
      _breed = widget.batch!.breed ?? breedsWithWeightStandards.first['value']!;
      _status = widget.batch!.status.toLowerCase();
      _startDate = widget.batch!.commencementDate;
      _expectedEndDate = widget.batch!.expectedEndDate;
      _selectedFarmId = widget.batch!.farmId;
      _sourceLocationController.text = widget.batch!.sourceLocation ?? '';
      _hatcherySourceController.text = widget.batch!.hatcherySource ?? '';
      _notesController.text = widget.batch!.notes ?? '';
    }
  }

  @override
  void dispose() {
    _nameController.dispose();
    _sizeController.dispose();
    _costController.dispose();
    _sourceLocationController.dispose();
    _hatcherySourceController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) {
      HapticFeedback.vibrate(); 
      return;
    }

    setState(() => _isLoading = true);
    final initialChicks = int.parse(_sizeController.text);
    final costPerChick = double.tryParse(_costController.text) ?? 0.0;

    final data = {
      'name': _nameController.text.trim(),
      'initial_count': initialChicks,
      'cost_per_bird': costPerChick,
      'total_acquisition_cost': initialChicks * costPerChick,
      'breed': _breed,
      'start_date': DateFormat('yyyy-MM-dd').format(_startDate!),
      if (_expectedEndDate != null) 'expected_end_date': DateFormat('yyyy-MM-dd').format(_expectedEndDate!),
      'status': _status,
      if (_selectedFarmId != null && _selectedFarmId!.trim().isNotEmpty) 'farm_id': _selectedFarmId,
      if (_sourceLocationController.text.trim().isNotEmpty) 'source_location': _sourceLocationController.text.trim(),
      if (_hatcherySourceController.text.trim().isNotEmpty) 'hatchery_source': _hatcherySourceController.text.trim(),
      if (_notesController.text.trim().isNotEmpty) 'notes': _notesController.text.trim(),
    };

    try {
      if (widget.batch != null) {
        await ApiClient.instance.put('${ApiEndpoints.batches}${widget.batch!.id}', data: data);
      } else {
        await ApiClient.instance.post(ApiEndpoints.batches, data: data);
      }

      if (mounted) {
        HapticFeedback.heavyImpact();
        ToastService.showSuccess(context, widget.batch != null ? 'Batch updated' : 'Batch created');
        ref.read(broilerProvider.notifier).fetchBatches();
        Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) {
        HapticFeedback.vibrate();
        String message = widget.batch != null ? 'Failed to update batch' : 'Failed to create batch';
        if (e is DioException) {
          message = getFriendlyErrorMessage(e);
        } else {
          message = '$message: $e';
        }
        ToastService.showError(context, message);
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom + 24,
        left: 24,
        right: 24,
        top: 24,
      ),
      child: Form(
        key: _formKey,
        autovalidateMode: AutovalidateMode.onUserInteraction,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                widget.batch != null ? 'Edit Batch' : 'Add New Batch',
                style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 24),
              ref.watch(farmsProvider).when(
                    data: (farms) {
                      if (farms.isEmpty) return const SizedBox.shrink();
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 16),
                        child: DropdownButtonFormField<String>(
                          initialValue: _selectedFarmId,
                          decoration: InputDecoration(
                            labelText: 'Farm / Location',
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          items: farms
                              .map((f) => DropdownMenuItem(
                                    value: f['id'].toString(),
                                    child: Text(f['name']),
                                  ))
                              .toList(),
                          onChanged: (v) {
                            if (v != null) {
                              HapticFeedback.selectionClick();
                              setState(() => _selectedFarmId = v);
                            }
                          },
                        ),
                      );
                    },
                    loading: () => const Padding(
                      padding: EdgeInsets.only(bottom: 16),
                      child: Center(child: LinearProgressIndicator()),
                    ),
                    error: (e, s) => const SizedBox.shrink(),
                  ),
              CustomInput(
                label: 'Batch Name',
                hintText: 'e.g., Flock A - Q1',
                controller: _nameController,
                validator: (v) => v?.isEmpty ?? true ? 'Required' : null,
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: CustomInput(
                      label: 'Initial Count',
                      hintText: 'e.g., 500',
                      controller: _sizeController,
                      keyboardType: TextInputType.number,
                      onChanged: (_) => setState(() {}),
                      validator: (v) {
                        if (v == null || v.isEmpty) return 'Required';
                        final count = int.tryParse(v);
                        if (count == null) return 'Invalid';
                        if (count <= 0) return '> 0';
                        return null;
                      },
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: CustomInput(
                      label: 'Cost per Chick (KES)',
                      hintText: 'e.g., 75',
                      controller: _costController,
                      keyboardType: TextInputType.number,
                      onChanged: (_) => setState(() {}),
                    ),
                  ),
                ],
              ),
              // Live total cost preview
              Builder(builder: (context) {
                final count = int.tryParse(_sizeController.text);
                final cost = double.tryParse(_costController.text);
                if (count != null && cost != null && count > 0 && cost > 0) {
                  final total = count * cost;
                  return Container(
                    margin: const EdgeInsets.only(top: 8),
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                    decoration: BoxDecoration(
                      color: Theme.of(context).colorScheme.primary.withAlpha(20),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: Theme.of(context).colorScheme.primary.withAlpha(60),
                      ),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.receipt_long_rounded,
                            size: 18,
                            color: Theme.of(context).colorScheme.primary),
                        const SizedBox(width: 10),
                        Text(
                          'Total Acquisition Cost: KES ${total.toStringAsFixed(2)}',
                          style: TextStyle(
                            fontWeight: FontWeight.w600,
                            color: Theme.of(context).colorScheme.primary,
                          ),
                        ),
                      ],
                    ),
                  );
                }
                return const SizedBox.shrink();
              }),
              const SizedBox(height: 16),
              DropdownButtonFormField<String>(
                initialValue: _breed,
                decoration: InputDecoration(
                  labelText: 'Breed',
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                ),
                items: breedsWithWeightStandards
                    .map((b) => DropdownMenuItem(value: b['value'], child: Text(b['label']!)))
                    .toList(),
                onChanged: (v) {
                  if (v != null) {
                    HapticFeedback.selectionClick();
                    setState(() => _breed = v);
                  }
                },
              ),
              const SizedBox(height: 16),
              DropdownButtonFormField<String>(
                initialValue: _status,
                decoration: InputDecoration(
                  labelText: 'Status',
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                ),
                items: ['active', 'completed', 'sold', 'culled']
                    .map((s) => DropdownMenuItem(value: s, child: Text(s.toUpperCase())))
                    .toList(),
                onChanged: (v) {
                  if (v != null) {
                    HapticFeedback.selectionClick();
                    setState(() => _status = v);
                  }
                },
              ),
              const SizedBox(height: 16),
              ListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Commencement Date'),
                subtitle: Text(DateFormat('yyyy-MM-dd').format(_startDate!)),
                trailing: const Icon(LucideIcons.calendar),
                onTap: () async {
                  HapticFeedback.lightImpact();
                  final picked = await showDatePicker(
                    context: context,
                    initialDate: _startDate!,
                    firstDate: DateTime(2020),
                    lastDate: DateTime(2030),
                  );
                  if (picked != null) setState(() => _startDate = picked);
                },
              ),
              const SizedBox(height: 16),
              ListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Expected End Date (Optional)'),
                subtitle: Text(_expectedEndDate != null ? DateFormat('yyyy-MM-dd').format(_expectedEndDate!) : 'Select Date'),
                trailing: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (_expectedEndDate != null)
                      IconButton(
                        icon: const Icon(LucideIcons.x, size: 20),
                        onPressed: () => setState(() => _expectedEndDate = null),
                      ),
                    const Icon(LucideIcons.calendar),
                  ],
                ),
                onTap: () async {
                  HapticFeedback.lightImpact();
                  final picked = await showDatePicker(
                    context: context,
                    initialDate: _expectedEndDate ?? _startDate!.add(const Duration(days: 42)),
                    firstDate: _startDate!,
                    lastDate: DateTime(2030),
                  );
                  if (picked != null) setState(() => _expectedEndDate = picked);
                },
              ),
              const SizedBox(height: 16),
              CustomInput(
                label: 'Hatchery Source (Optional)',
                hintText: 'e.g., Kenchic, local supplier',
                controller: _hatcherySourceController,
              ),
              const SizedBox(height: 16),
              CustomInput(
                label: 'Source Location (Optional)',
                hintText: 'e.g., Thika Road Office',
                controller: _sourceLocationController,
              ),
              const SizedBox(height: 16),
              CustomInput(
                label: 'Notes (Optional)',
                hintText: 'Any extra details',
                controller: _notesController,
              ),
              const SizedBox(height: 24),
              CustomButton(
                text: widget.batch != null ? 'Update Batch' : 'Create Batch',
                onPressed: _submit,
                isLoading: _isLoading,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
